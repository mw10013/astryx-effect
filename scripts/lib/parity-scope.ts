import path from "node:path";

import * as Data from "effect/Data";
import * as Effect from "effect/Effect";

import { git } from "./git.ts";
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

const gitLines = (args: readonly string[]) =>
  git(args).pipe(
    Effect.map((output) => output.split("\n").filter((line) => line !== "")),
  );

/**
 * The files the branch changes against its merge base with `UPSTREAM`,
 * committed, staged, unstaged and untracked. A changed file that is neither
 * traced nor inert, such as the harness, `parity/shared`, a config or the
 * lockfile, draws every case, as does a checkout with no merge base.
 */
export const branchScope = Effect.gen(function* () {
  // merge-base returns 1 when the two histories have no common ancestor.
  const base = (yield* git(["merge-base", "HEAD", UPSTREAM], {
    allowExitOne: true,
  })).trim();
  if (base === "")
    return Scope.Everything({
      reason: `HEAD has no merge base with ${UPSTREAM}`,
    });
  const files = [
    ...new Set([
      ...(yield* gitLines(["diff", "--name-only", "--no-renames", base])),
      ...(yield* gitLines(["ls-files", "--others", "--exclude-standard"])),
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

/** A listed case: its id and the folders it draws, its own first. */
interface OnlyCandidate {
  readonly id: string;
  readonly folders: readonly string[];
}

class NoCaseMatchesError extends Data.TaggedError("NoCaseMatchesError")<{
  readonly only: string;
  readonly components: readonly string[];
}> {
  override get message() {
    return [
      `--only ${this.only} matches no parity case, so nothing would be checked.`,
      `Pass a component, or the start of a case id, in any case: ${this.components.join(", ")}.`,
    ].join("\n");
  }
}

/**
 * The cases `--only` draws: those whose id starts with one of its
 * comma-separated names, or whose own folder one names, ignoring case, so
 * `Skeleton`, `skeleton` and `FormLayout` all pick their component. Fails on a
 * name that picks none, naming it and the components.
 */
export const selectOnly = <A extends OnlyCandidate>(
  only: string,
  cases: readonly A[],
): Effect.Effect<readonly A[], NoCaseMatchesError> => {
  const names = only.split(",");
  const matches = (name: string, { id, folders: [own] }: A) =>
    id.toLowerCase().startsWith(name.toLowerCase()) ||
    own?.toLowerCase() === name.toLowerCase();
  const unmatched = names.find(
    (name) => !cases.some((item) => matches(name, item)),
  );
  return unmatched === undefined
    ? Effect.succeed(
        cases.filter((item) => names.some((name) => matches(name, item))),
      )
    : Effect.fail(
        new NoCaseMatchesError({
          only: unmatched,
          components: [
            ...new Set(cases.flatMap(({ folders: [own] }) => own ?? [])),
          ].toSorted((a, b) => a.localeCompare(b)),
        }),
      );
};
