import type { Plugin } from "vite";

/** Each `effect/*` module a component file imports. */
export declare const effectImports: () => readonly string[];

/** Lists `effectImports()` in every environment's `optimizeDeps.include`. See `vite.js`. */
export declare const astryxEffect: () => Plugin;
