import path from "node:path";

import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as ChildProcess from "effect/process/ChildProcess";
import * as ChildProcessSpawner from "effect/process/ChildProcessSpawner";

import type { ModuleGraph } from "./parity-server.ts";

const ROOT = path.join(import.meta.dirname, "../..");
const COMPONENTS = path.join(ROOT, "parity/components");
const PARITY = path.join(ROOT, "parity");

/** The branch every scoped run compares against. */
export const UPSTREAM = "origin/main";

/**
 * Which cases a run draws: every one, for a reason, or the ones the branch's
 * changed files can reach. `traced` are the changed files the parity build
 * may read as modules, which the module graph decides.
 */
export type Scope = Data.TaggedEnum<{
  Everything: { readonly reason: string };
  Changed: {
    readonly base: string;
    readonly files: readonly string[];
    readonly traced: readonly string[];
  };
}>;
export const Scope = Data.taggedEnum<Scope>();

/** Changed paths the parity build reads only as modules. */
const TRACED = [/^src\//u, /^parity\/components\//u];

/**
 * Changed paths no parity page or the harness reads: the site, tests, deploy
 * stacks, docs, skills, and scripts other than the harness.
 */
const INERT = [
  /^site\//u,
  /^test\//u,
  /^stacks\//u,
  /^\.claude\//u,
  /^scripts\/(?!parity\.ts$|lib\/)/u,
  /\.md$/u,
  /^LICENSE$/u,
  /^alchemy\.run\.ts$/u,
];

const git = (args: readonly string[]) =>
  Effect.flatMap(ChildProcessSpawner.ChildProcessSpawner, (spawner) =>
    spawner.lines(ChildProcess.make("git", args, { cwd: ROOT })),
  ).pipe(Effect.map((lines) => lines.filter((line) => line !== "")));

/**
 * The files the branch changes against its merge base with `UPSTREAM`,
 * committed, staged, unstaged and untracked. A changed file that is neither
 * traced nor inert, such as the harness, `parity/shared`, a config or the
 * lockfile, draws every case, as does a checkout with no merge base.
 */
export const branchScope = Effect.gen(function* () {
  const [base] = yield* git(["merge-base", "HEAD", UPSTREAM]);
  if (base === undefined)
    return Scope.Everything({
      reason: `HEAD has no merge base with ${UPSTREAM}`,
    });
  const files = [
    ...new Set([
      ...(yield* git(["diff", "--name-only", "--no-renames", base])),
      ...(yield* git(["ls-files", "--others", "--exclude-standard"])),
    ]),
  ].toSorted();
  const untraceable = files.find(
    (file) =>
      !TRACED.some((pattern) => pattern.test(file)) &&
      !INERT.some((pattern) => pattern.test(file)),
  );
  if (untraceable !== undefined)
    return Scope.Everything({
      reason: `${untraceable} changed, which the module graph can't trace`,
    });
  return Scope.Changed({
    base,
    files,
    traced: files.filter((file) =>
      TRACED.some((pattern) => pattern.test(file)),
    ),
  });
}).pipe(Effect.withSpan("ParityScope.branchScope"));

/**
 * What the traced files reach: every case, when one reaches a top-level
 * parity page module outside a component folder, since that module draws
 * every case; else each component folder whose files import one, directly or
 * through `src/` and `parity/shared/`, with the changed files it reaches. A
 * file the build never read reaches nothing.
 */
export type Reach = Data.TaggedEnum<{
  Everything: { readonly reason: string };
  Folders: { readonly folders: ReadonlyMap<string, readonly string[]> };
}>;
export const Reach = Data.taggedEnum<Reach>();

export const reach = (graph: ModuleGraph, traced: readonly string[]): Reach => {
  const importers = new Map<string, string[]>();
  for (const [file, imports] of graph) {
    for (const imported of imports) {
      importers.set(imported, [...(importers.get(imported) ?? []), file]);
    }
  }
  const folders = new Map<string, Set<string>>();
  for (const changed of traced) {
    const start = path.join(ROOT, changed);
    if (!graph.has(start)) continue;
    const seen = new Set([start]);
    for (const file of seen) {
      if (file.startsWith(`${COMPONENTS}/`)) {
        const folder = path.relative(COMPONENTS, file).split(path.sep)[0] ?? "";
        folders.set(folder, (folders.get(folder) ?? new Set()).add(changed));
        continue;
      }
      if (path.dirname(file) === PARITY)
        return Reach.Everything({
          reason: `${changed} reaches parity/${path.basename(file)}, which draws every case`,
        });
      for (const importer of importers.get(file) ?? []) seen.add(importer);
    }
  }
  return Reach.Folders({
    folders: new Map(
      [...folders].map(([folder, files]) => [folder, [...files]]),
    ),
  });
};
