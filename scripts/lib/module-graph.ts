import type { Plugin } from "vite";

/**
 * Each module a build read, by its file path, and the files it imports,
 * statically or dynamically, before tree shaking drops any.
 */
export type ModuleGraph = ReadonlyMap<string, readonly string[]>;

/** A module id less its query, which an HTML page's inline script carries. */
const fileOf = (id: string) => id.split("?")[0] ?? id;

export const moduleGraph = () => {
  const graph = new Map<string, readonly string[]>();
  const plugin: Plugin = {
    name: "module-graph",
    buildEnd() {
      for (const id of this.getModuleIds()) {
        const info = this.getModuleInfo(id);
        if (info === null) continue;
        graph.set(fileOf(id), [
          ...(graph.get(fileOf(id)) ?? []),
          ...[...info.importedIds, ...info.dynamicallyImportedIds].map(fileOf),
        ]);
      }
    },
  };
  return { graph: graph as ModuleGraph, plugin };
};

/**
 * The files `entries` reach, themselves included, less those `isExcluded`
 * names and what only they reach.
 */
export const reachable = (
  graph: ModuleGraph,
  entries: Iterable<string>,
  isExcluded: (file: string) => boolean = () => false,
): ReadonlySet<string> => {
  const seen = new Set(entries);
  for (const file of seen) {
    for (const imported of graph.get(file) ?? [])
      if (!isExcluded(imported)) seen.add(imported);
  }
  return seen;
};
