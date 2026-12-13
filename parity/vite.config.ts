/**
 * Serves the two parity pages, `astryx.html` and `effect.html`, for
 * `scripts/parity.ts`, and `gallery.html`, which draws both sides live, for
 * `scripts/parity-gallery.ts`.
 */
import path from "node:path";

import stylex from "@stylexjs/unplugin";
import { defineConfig, type PluginOption } from "vite-plus";

/**
 * Astryx's charts, from the source the canary package ships: charts is
 * published only as a canary, whose peer is the matching core canary, so its
 * source compiles against this repo's Astryx core like core's own.
 */
const ASTRYX_CHARTS = path.join(
  import.meta.dirname,
  "../node_modules/@astryxdesign/charts/src/index.ts",
);

export default defineConfig({
  root: import.meta.dirname,
  // Its own dep cache: the site's dev server shares the default one, and each
  // server rewrites it for its own config, deleting the files the other serves.
  cacheDir: "../node_modules/.vite/parity",
  server: { host: "127.0.0.1" },
  resolve: {
    alias: { "astryx-charts-source": ASTRYX_CHARTS },
  },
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
