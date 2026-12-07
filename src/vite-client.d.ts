/**
 * The types of `virtual:astryx-effect/client`, which `astryxEffect({ client })`
 * serves. Add `astryx-effect/vite-client` to `compilerOptions.types`.
 */
declare module "virtual:astryx-effect/client" {
  /** The client's entry script, as the page loads it. */
  export const script: string;
  /** The page's stylesheets, as the page links them. */
  export const styles: readonly string[];
  /** In dev, what Vite's HTML transforms add to `<head>`; empty in a build. */
  export const head: string;
}
