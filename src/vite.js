/**
 * A Vite plugin for apps that use these components. StyleX's Vite plugin
 * keeps this package out of dependency optimization so it can compile the
 * components, and Vite never optimizes an import made from inside
 * `node_modules`. The components' `effect/*` imports would then load as raw
 * modules beside the app's optimized `effect`, and the page would run two
 * Effects. This plugin lists those imports in every Vite environment's
 * `optimizeDeps.include`, the browser's and each server's, such as a Worker's
 * dev render, so both load the optimized copy. The top-level
 * `optimizeDeps` would reach the browser alone.
 *
 * It is JavaScript because Vite loads its config in Node, and Node strips no
 * types from a file inside `node_modules`.
 *
 * @module
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const EFFECT_IMPORT = /from "(?<specifier>effect\/[^"]+)"/gu;

/** @returns {ReadonlyArray<string>} Each `effect/*` module a component file imports. */
export const effectImports = () => {
  /** @type {Set<string>} */
  const found = new Set();
  for (const file of readdirSync(import.meta.dirname)) {
    if (!file.endsWith(".ts") || file.endsWith(".test.ts")) continue;
    if (file.endsWith(".d.ts")) continue;
    const source = readFileSync(path.join(import.meta.dirname, file), "utf8");
    for (const match of source.matchAll(EFFECT_IMPORT)) {
      const specifier = match.groups?.specifier;
      if (specifier !== undefined) found.add(specifier);
    }
  }
  return [...found].toSorted((a, b) => a.localeCompare(b));
};

/** @returns {import("vite").Plugin} */
export const astryxEffect = () => ({
  name: "astryx-effect",
  configEnvironment: () => ({
    optimizeDeps: { include: [...effectImports()] },
  }),
});
