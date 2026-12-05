#!/usr/bin/env vpx
/**
 * Prints, for each port in `src/`, how the StyleX blocks of the
 * Astryx files its "Copied from Astryx <version> `<path>`" comments name
 * changed between two Astryx versions, so an upgrade knows which copied
 * blocks to update. `--all` prints each changed file's whole diff instead.
 *
 *   vp run astryx:style-diff <from> <to> [--all]
 *
 * Each version's `@astryxdesign/core` source comes from its npm tarball,
 * cached in `.cache/astryx-src/<version>/`, so later runs work offline.
 * Exits 1 when a comment names a version other than <from> or a path <from>
 * does not have, or when a port mentions <from> where no such comment reads.
 * Only top-level `const x = stylex.*(...)` blocks count as StyleX, and a
 * change to their comments alone is named but not printed: a changed constant
 * those blocks use, and the comment hunks, show only under `--all`.
 */
import path from "node:path";

import { NodeRuntime, NodeServices } from "@effect/platform-node";
import { app } from "@mw10013/rigging/core/app";
import * as Argument from "effect/cli/Argument";
import * as Command from "effect/cli/Command";
import * as Flag from "effect/cli/Flag";
import * as Console from "effect/Console";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as ChildProcess from "effect/process/ChildProcess";
import * as ChildProcessSpawner from "effect/process/ChildProcessSpawner";
import * as Schema from "effect/Schema";

import {
  diffHunks,
  parseProvenance,
  stylexBlocks,
  withoutComments,
} from "./lib/astryx-provenance.ts";

class AstryxSourceError extends Schema.TaggedError<AstryxSourceError>()(
  "AstryxSourceError",
  { message: Schema.String },
) {}

class ProvenanceError extends Schema.TaggedError<ProvenanceError>()(
  "ProvenanceError",
  { message: Schema.String },
) {}

/**
 * How one Astryx file changed: its StyleX blocks' hunks, whether those hunks
 * change more than comments, and its whole diff.
 */
interface FileChange {
  readonly style: string;
  readonly styleCode: boolean;
  readonly whole: string;
}

const PORTS_DIR = path.join(app().root, "src");
const CACHE_DIR = path.join(app().root, ".cache", "astryx-src");

const sourceDir = Effect.fn("AstryxStyleDiff.sourceDir")(function* (
  version: string,
) {
  const fs = yield* FileSystem.FileSystem;
  const dir = path.join(CACHE_DIR, version);
  const src = path.join(dir, "package", "src");
  if (yield* fs.exists(src)) return src;
  const url = `https://registry.npmjs.org/@astryxdesign/core/-/core-${version}.tgz`;
  const failed = (why: string) =>
    new AstryxSourceError({ message: `${url}: ${why}` });
  const tarball = yield* HttpClient.get(url).pipe(
    Effect.flatMap(HttpClientResponse.filterStatusOk),
    Effect.flatMap((response) => response.arrayBuffer),
    Effect.mapError((error) => failed(error.message)),
  );
  yield* fs.remove(dir, { recursive: true, force: true });
  yield* fs.makeDirectory(dir, { recursive: true });
  const file = path.join(dir, "core.tgz");
  yield* fs.writeFile(file, new Uint8Array(tarball));
  const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
  const code = yield* spawner.exitCode(
    ChildProcess.make("tar", ["-xzf", file, "-C", dir, "package/src"]),
  );
  if (code !== 0) return yield* failed(`tar exited with code ${String(code)}`);
  yield* fs.remove(file);
  return src;
});

const gitDiff = Effect.fn("AstryxStyleDiff.gitDiff")(function* (
  before: string,
  after: string,
) {
  const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
  return diffHunks(
    yield* spawner.string(
      ChildProcess.make("git", [
        "diff",
        "--no-index",
        "--no-color",
        before,
        after,
      ]),
    ),
  );
});

const run = Effect.fn("AstryxStyleDiff.run")(function* (
  from: string,
  to: string,
  all: boolean,
) {
  const fs = yield* FileSystem.FileSystem;
  const [fromSrc, toSrc] = yield* Effect.all([sourceDir(from), sourceDir(to)], {
    concurrency: 2,
  });
  const scratch = yield* fs.makeTempDirectoryScoped();

  const styleFile = Effect.fnUntraced(function* (
    file: string,
    out: string,
    strip: boolean,
  ) {
    const blocks = stylexBlocks(yield* fs.readFileString(file));
    yield* fs.makeDirectory(path.dirname(out), { recursive: true });
    yield* fs.writeFileString(
      out,
      (strip ? blocks.map(withoutComments) : blocks).join("\n\n"),
    );
    return out;
  });
  const styleDiff = Effect.fnUntraced(function* (
    astryxPath: string,
    strip: boolean,
  ) {
    const kind = strip ? "code" : "full";
    return yield* gitDiff(
      yield* styleFile(
        path.join(fromSrc, astryxPath),
        path.join(scratch, kind, "from", astryxPath),
        strip,
      ),
      yield* styleFile(
        path.join(toSrc, astryxPath),
        path.join(scratch, kind, "to", astryxPath),
        strip,
      ),
    );
  });
  const diffFile = Effect.fnUntraced(function* (astryxPath: string) {
    const before = path.join(fromSrc, astryxPath);
    const after = path.join(toSrc, astryxPath);
    if (!(yield* fs.exists(after)))
      return {
        style: `removed in ${to}`,
        styleCode: true,
        whole: `removed in ${to}`,
      };
    return {
      style: yield* styleDiff(astryxPath, false),
      styleCode: (yield* styleDiff(astryxPath, true)) !== "",
      whole: yield* gitDiff(before, after),
    };
  });
  const changes = new Map<string, FileChange>();
  const change = Effect.fnUntraced(function* (astryxPath: string) {
    const known = changes.get(astryxPath);
    if (known !== undefined) return known;
    const result: FileChange = yield* diffFile(astryxPath);
    changes.set(astryxPath, result);
    return result;
  });

  const problems: string[] = [];
  const ports = (yield* fs.readDirectory(PORTS_DIR))
    .filter((name) => /\.tsx?$/u.test(name) && !name.endsWith(".test.ts"))
    .toSorted();
  for (const port of ports) {
    const named = new Map<string, number[]>();
    const source = yield* fs.readFileString(path.join(PORTS_DIR, port));
    const provenance = parseProvenance(source);
    const mentions = source.split(from).length - 1;
    const parsed = provenance.filter((p) => p.version === from).length;
    if (mentions > parsed)
      problems.push(
        `src/${port} mentions ${from} ${String(mentions)} times, but only ${String(parsed)} read as "Copied from Astryx ${from} \`<path>\`"`,
      );
    for (const { line, version, paths } of provenance) {
      const where = `src/${port}:${String(line)}`;
      if (version !== from) problems.push(`${where} names Astryx ${version}`);
      if (paths.length === 0) problems.push(`${where} names no Astryx path`);
      for (const astryxPath of paths) {
        if (yield* fs.exists(path.join(fromSrc, astryxPath)))
          named.set(astryxPath, [...(named.get(astryxPath) ?? []), line]);
        else problems.push(`${where}: ${from} has no \`${astryxPath}\``);
      }
    }
    const output: string[] = [];
    for (const [astryxPath, lines] of named) {
      const { style, styleCode, whole } = yield* change(astryxPath);
      if (whole === "") continue;
      const hunks = all ? whole : styleCode ? style : "";
      const status = styleCode
        ? "StyleX changed"
        : style === ""
          ? "StyleX unchanged, other code changed"
          : "StyleX code unchanged, its comments changed";
      output.push(`  ${astryxPath} (lines ${lines.join(", ")}): ${status}`);
      if (hunks !== "") output.push(hunks.replaceAll(/^/gmu, "    "));
    }
    if (output.length > 0)
      yield* Console.log(`src/${port}\n${output.join("\n")}\n`);
  }

  const styled = [...changes].filter(([, c]) => c.styleCode).map(([p]) => p);
  const touched = [...changes].filter(([, c]) => c.whole !== "").length;
  yield* Console.log(
    `${String(changes.size)} Astryx files named: ${String(touched)} changed from ${from} to ${to}, ${String(styled.length)} in their StyleX.`,
  );
  if (styled.length > 0)
    yield* Console.log(`StyleX changed: ${styled.toSorted().join(", ")}`);
  if (problems.length > 0)
    return yield* new ProvenanceError({ message: problems.join("\n") });
}, Effect.scoped);

Command.make(
  "astryx-style-diff",
  {
    from: Argument.String("from").pipe(
      Argument.withDescription(
        "The Astryx version the ports name, such as 0.7.17",
      ),
    ),
    to: Argument.String("to").pipe(
      Argument.withDescription("The Astryx version to upgrade to"),
    ),
    all: Flag.Boolean("all").pipe(
      Flag.withDescription(
        "Print each changed file's whole diff, not only its StyleX",
      ),
      Flag.withDefault(false),
    ),
  },
  ({ from, to, all }) => run(from, to, all),
).pipe(
  Command.withDescription(
    "Diff the Astryx files the ports copy from between two Astryx versions",
  ),
  Command.run({ version: "1.0.0" }),
  Effect.catchTag(["AstryxSourceError", "ProvenanceError"], (error) =>
    Console.error(error.message).pipe(
      Effect.andThen(
        Effect.sync(() => {
          process.exitCode = 1;
        }),
      ),
    ),
  ),
  Effect.provide([NodeServices.layer, FetchHttpClient.layer]),
  (effect) => {
    NodeRuntime.runMain(effect);
  },
);
