import type { Plugin } from "vite";

/** Each `effect/*` module a component file imports. */
export declare const effectImports: () => readonly string[];

/** The app's Effect UI client, which a server that renders its own pages loads. */
export interface Client {
  /** The client's entry script, from the root: `src/entry.client.ts`. */
  readonly entry: string;
  /** The page's stylesheet, from the root: `src/styles.css`. */
  readonly styles: string;
}

/**
 * The plugins an app that uses these components needs: StyleX, set as the
 * components were built, and their `effect/*` imports in every environment's
 * `optimizeDeps.include`. Given a `client`, it builds that client first and
 * hands the server its files as `virtual:astryx-effect/client`. See the
 * README's Setup.
 */
export declare const astryxEffect: (options?: {
  readonly client?: Client;
}) => Plugin[];
