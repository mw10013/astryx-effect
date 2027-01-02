/**
 * What passed, keyed by the machine and by the paths and content of the files
 * it came from, so a check with the same key need not run again. The store is
 * in the main checkout's `.cache/passes/`, which every worktree shares.
 */
import { createHash } from "node:crypto";
import os from "node:os";
import path from "node:path";

import * as Clock from "effect/Clock";
import * as Console from "effect/Console";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";

import { git } from "./git.ts";

export const ROOT = path.join(import.meta.dirname, "../..");

/** Part of every key. */
const ENVIRONMENT = [
  // pnpm's record of what is installed, which stands for `node_modules`.
  "node_modules/.pnpm/lock.yaml",
  "package.json",
  "tsconfig.json",
];

const MACHINE = [
  process.version,
  process.platform,
  process.arch,
  os.release(),
  Intl.DateTimeFormat().resolvedOptions().timeZone,
  process.env.LANG,
].join(" ");

const PASS_LIFETIME = Duration.days(14);
/** More than one, so a switch of branch finds its own. */
const PASSES_PER_NAME = 4;

/**
 * A path from the root, or undefined for what the key leaves out: an installed
 * package, a file elsewhere, and a bundler's virtual module, which has no path.
 */
export const localPath = (file: string) => {
  if (!path.isAbsolute(file)) return undefined;
  const relative = path.relative(ROOT, file);
  return relative.startsWith("..") ||
    path.isAbsolute(relative) ||
    relative.split(path.sep).includes("node_modules")
    ? undefined
    : relative;
};

const sha = (data: string | Uint8Array) =>
  createHash("sha256").update(data).digest("base64url");

/** Gives the key of a list of files, and reads each file once. */
export const contentKeys = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem;
  const contents = new Map<string, string>();
  const keys = new Map<string, string>();

  const names = (folder: string) =>
    fs.readDirectory(path.join(ROOT, folder), { recursive: true }).pipe(
      Effect.map((found) =>
        found
          .filter((name) => !name.includes("node_modules"))
          .toSorted()
          .join("\n"),
      ),
    );
  const contentOf = Effect.fnUntraced(function* (file: string) {
    const known = contents.get(file);
    if (known !== undefined) return known;
    const info = yield* fs.stat(path.join(ROOT, file)).pipe(Effect.option);
    if (Option.exists(info, ({ type }) => type === "Directory")) {
      const hash = sha(yield* names(file));
      contents.set(file, hash);
      return hash;
    }
    const bytes = yield* fs.readFile(path.join(ROOT, file)).pipe(Effect.option);
    const hash = Option.match(bytes, { onNone: () => "gone", onSome: sha });
    contents.set(file, hash);
    return hash;
  });

  return Effect.fnUntraced(function* (files: readonly string[]) {
    const all = [...new Set([...files, ...ENVIRONMENT])].toSorted();
    const list = all.join("\n");
    const known = keys.get(list);
    if (known !== undefined) return known;
    const hashes = yield* Effect.forEach(all, contentOf, { concurrency: 32 });
    const key = sha([MACHINE, list, ...hashes].join("\n"));
    keys.set(list, key);
    return key;
  });
}).pipe(Effect.withSpan("Passes.contentKeys"));

export interface Pass<A> {
  /** Paths from the root. A folder counts by the names under it. */
  readonly files: readonly string[];
  readonly value: A;
}

export const openPasses = Effect.fn("Passes.open")(function* <A>(
  check: string,
  value: Schema.Codec<A, unknown>,
) {
  const fs = yield* FileSystem.FileSystem;
  const common = yield* git([
    "rev-parse",
    "--path-format=absolute",
    "--git-common-dir",
  ]);
  const folder = path.join(path.dirname(common.trim()), ".cache/passes");
  const file = path.join(folder, `${check}.json`);
  const Store = Schema.fromJsonString(
    Schema.Struct({
      // Many names share a list, so each is stored once.
      lists: Schema.Array(Schema.Array(Schema.String)),
      passes: Schema.Record(
        Schema.String,
        Schema.Array(
          Schema.Struct({
            list: Schema.Int,
            key: Schema.String,
            at: Schema.Number,
            value,
          }),
        ),
      ),
    }),
  );
  const now = yield* Clock.currentTimeMillis;
  const oldest = now - Duration.toMillis(PASS_LIFETIME);

  const read = fs.readFileString(file).pipe(
    Effect.flatMap(Schema.decodeEffect(Store)),
    Effect.orElseSucceed(() => ({ lists: [], passes: {} })),
    Effect.map(
      ({ lists, passes }) =>
        new Map(
          Object.entries(passes).map(([name, found]) => [
            name,
            found.flatMap(({ list, key, at, value }) => {
              const files = lists[list];
              return files === undefined || at < oldest
                ? []
                : [{ files, key, at, value }];
            }),
          ]),
        ),
    ),
  );

  const isWrittenSince = Effect.fnUntraced(
    function* (listed: string, started: number) {
      const at = path.join(ROOT, listed);
      const isLate = ({ mtime }: FileSystem.File.Info) =>
        Option.exists(mtime, (time) => time.getTime() >= started);
      const info = yield* fs.stat(at);
      if (isLate(info) || info.type !== "Directory") return isLate(info);
      // Adding a file writes the folder it is in, not the ones above.
      const names = yield* fs.readDirectory(at, { recursive: true });
      const within = yield* Effect.forEach(
        names.filter((name) => !name.includes("node_modules")),
        (name) => fs.stat(path.join(at, name)),
        { concurrency: 32 },
      );
      return within.some((info) => info.type === "Directory" && isLate(info));
    },
    Effect.orElseSucceed(() => true),
  );

  const known = yield* read;
  const keyOf = yield* contentKeys;

  return {
    /** The pass of this name whose files are now as they were. */
    find: Effect.fnUntraced(function* (name: string) {
      for (const pass of known.get(name) ?? [])
        if ((yield* keyOf(pass.files)) === pass.key)
          return Option.some<Pass<A>>(pass);
      return Option.none<Pass<A>>();
    }),

    /**
     * Adds the passes of a run that began at `started` to what other runs have
     * stored since. One whose file was written after that is dropped: the run
     * may have read it before.
     */
    save: Effect.fn("Passes.save")(function* (
      started: number,
      added: ReadonlyMap<string, Pass<A>>,
    ) {
      const written = new Set(
        yield* Effect.filter(
          new Set([
            ...ENVIRONMENT,
            ...[...added.values()].flatMap(({ files }) => files),
          ]),
          (listed) => isWrittenSince(listed, started),
          { concurrency: 32 },
        ),
      );
      if (written.size > 0)
        yield* Console.log(
          `Not every pass is kept: ${[...written].slice(0, 3).join(", ")}${written.size > 3 ? ` and ${String(written.size - 3)} more` : ""} changed during the run.`,
        );
      const stored = yield* read;
      for (const [name, { files, value }] of added) {
        if ([...ENVIRONMENT, ...files].some((listed) => written.has(listed)))
          continue;
        const key = yield* keyOf(files);
        const others = (stored.get(name) ?? []).filter(
          (pass) => pass.key !== key,
        );
        stored.set(
          name,
          [{ files, key, at: started, value }, ...others].slice(
            0,
            PASSES_PER_NAME,
          ),
        );
      }
      const places = new Map<string, number>();
      const lists: (readonly string[])[] = [];
      const place = (files: readonly string[]) => {
        const id = files.join("\n");
        const found = places.get(id) ?? lists.push(files) - 1;
        places.set(id, found);
        return found;
      };
      const passes = Object.fromEntries(
        [...stored].map(([name, found]) => [
          name,
          found.map(({ files, key, at, value }) => ({
            list: place(files),
            key,
            at,
            value,
          })),
        ]),
      );
      const text = yield* Schema.encodeEffect(Store)({ lists, passes });
      yield* fs.makeDirectory(folder, { recursive: true });
      // A rename swaps the file whole, so a run never reads half of one.
      const draft = `${file}.${String(process.pid)}`;
      yield* fs.writeFileString(draft, text);
      yield* fs.rename(draft, file);
    }),
  };
});
