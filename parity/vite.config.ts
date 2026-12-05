/**
 * Serves the two parity pages, `astryx.html` and `effect.html`, for
 * `scripts/parity.ts`, and `gallery.html`, which draws both sides live, for
 * `scripts/parity-gallery.ts`.
 */
import stylex from "@stylexjs/unplugin";
import { defineConfig, type PluginOption } from "vite-plus";

export default defineConfig({
  root: import.meta.dirname,
  // Its own dep cache: the site's dev server shares the default one, and each
  // server rewrites it for its own config, deleting the files the other serves.
  cacheDir: "../node_modules/.vite/parity",
  server: { host: "127.0.0.1" },
  plugins: [
    // The StyleX options a consuming app uses, so the port's own rules sit in
    // the same layer as in that app.
    stylex.vite({
      dev: true,
      // Debug keys (`color-k<hash>`) differ from the keys Astryx was built
      // with, so `stylex.props` would keep a port's rule beside the Astryx rule
      // that should replace it, and the `app` layer would win.
      debug: false,
      classNamePrefix: "app",
      useCSSLayers: { prefix: "app" },
    }) as PluginOption,
  ],
});
