/**
 * A Vite plugin for apps that use these components. StyleX's Vite plugin
 * keeps this package out of dependency optimization so it can compile the
 * components, and Vite never optimizes an import made from inside
 * `node_modules`. The components' `effect/*` imports would then load as raw
 * modules beside the app's optimized `effect`, and the page would run two
 * Effects. This plugin lists those imports in `optimizeDeps.include`, so both
 * load the optimized copy.
 *
 * @module
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import type { Plugin } from "vite";

const EFFECT_IMPORT = /from "(?<specifier>effect\/[^"]+)"/gu;

/** Each `effect/*` module a component file imports. */
export const effectImports = (): readonly string[] => {
  const found = new Set<string>();
  for (const file of readdirSync(import.meta.dirname)) {
    if (!file.endsWith(".ts") || file.endsWith(".test.ts")) continue;
    const source = readFileSync(path.join(import.meta.dirname, file), "utf8");
    for (const match of source.matchAll(EFFECT_IMPORT)) found.add(match[1]);
  }
  return [...found].toSorted();
};

export const astryxEffect = (): Plugin => ({
  name: "astryx-effect",
  config: () => ({ optimizeDeps: { include: [...effectImports()] } }),
});
