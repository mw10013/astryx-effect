import path from "node:path";

import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";

import { ListedCases } from "#parity/wire.ts";

import { type ModuleGraph, reachable } from "./module-graph.ts";
import type { Listed } from "./parity-case.ts";
import { localPath, openPasses, ROOT } from "./passes.ts";

const COMPONENTS = path.join(ROOT, "parity/components");
const ENTRIES = ["astryx", "effect"].map((page) =>
  path.join(ROOT, `parity/${page}.html`),
);

const Pages = Schema.Struct({
  listed: ListedCases,
  /** Each module of this repo and those it imports, paths from the root. */
  graph: Schema.Record(Schema.String, Schema.Array(Schema.String)),
});

export interface PagesRead {
  readonly listed: readonly [Listed, ...Listed[]];
  readonly graph: ModuleGraph;
}

const localGraph = (graph: ModuleGraph) =>
  Object.fromEntries(
    [...graph].flatMap(([file, imports]) => {
      const local = localPath(file);
      return local === undefined
        ? []
        : [[local, imports.flatMap((other) => localPath(other) ?? [])]];
    }),
  );

const absoluteGraph = (
  graph: Readonly<Record<string, readonly string[]>>,
): ModuleGraph =>
  new Map(
    Object.entries(graph).map(([file, imports]) => [
      path.join(ROOT, file),
      imports.map((other) => path.join(ROOT, other)),
    ]),
  );

/** The files that decide how any case is drawn and judged, beside its own. */
export const harnessFiles = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem;
  const found = yield* Effect.forEach(
    ["scripts/lib/**/*.ts", "parity/*.{html,css}", "parity/vite.config.ts"],
    (pattern) => fs.glob(pattern, { root: ROOT }),
  );
  return ["scripts/parity.ts", ...found.flat()];
}).pipe(Effect.withSpan("ParityPages.harnessFiles"));

/**
 * The cases and the graph: the stored ones while no file the build read has
 * changed, else those `build` reads.
 */
export const readPages = Effect.fn("ParityPages.read")(function* <E, R>(
  started: number,
  harness: readonly string[],
  build: Effect.Effect<PagesRead, E, R>,
) {
  const store = yield* openPasses("parity-pages", Pages);
  const known = yield* store.find("pages");
  if (Option.isSome(known)) {
    const { listed, graph } = known.value.value;
    return { listed, graph: absoluteGraph(graph) } satisfies PagesRead;
  }
  const pages = yield* build;
  const graph = localGraph(pages.graph);
  yield* store.save(
    started,
    new Map([
      [
        "pages",
        {
          // The pages glob the folder, so a file added to it is a new graph.
          files: [...harness, "parity/components", ...Object.keys(graph)],
          value: { listed: pages.listed, graph },
        },
      ],
    ]),
  );
  return { listed: pages.listed, graph: absoluteGraph(graph) };
});

/**
 * The files a case's picture comes from: the harness, the two pages, its own
 * folders and what they import, less the other components' folders, which the
 * pages load and the case doesn't draw.
 */
export const filesOf = (graph: ModuleGraph, harness: readonly string[]) => {
  const byFolders = new Map<string, readonly string[]>();
  return ({ folders }: Listed) => {
    const id = folders.toSorted().join("/");
    const known = byFolders.get(id);
    if (known !== undefined) return known;
    const own = folders.map((folder) => `${path.join(COMPONENTS, folder)}/`);
    const isOwn = (file: string) =>
      own.some((folder) => file.startsWith(folder));
    const files = reachable(
      graph,
      [...ENTRIES, ...[...graph.keys()].filter(isOwn)],
      (file) => file.startsWith(`${COMPONENTS}/`) && !isOwn(file),
    );
    const all = [
      ...harness,
      ...[...files].flatMap((file) => localPath(file) ?? []),
    ].toSorted();
    byFolders.set(id, all);
    return all;
  };
};
