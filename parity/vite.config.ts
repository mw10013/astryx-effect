/**
 * Serves the two parity pages, `astryx.html` and `effect.html`, for
 * `scripts/parity.ts`, and `gallery.html`, which draws both sides live, for
 * `scripts/parity-gallery.ts`.
 */
import { existsSync } from "node:fs";
import path from "node:path";

import stylex from "@stylexjs/unplugin";
import { defineConfig, type PluginOption } from "vite-plus";

/**
 * Astryx's charts, from source: the version that matches this repo's Astryx
 * core was never published. `wt init` links `refs/`.
 */
const ASTRYX_CHARTS = path.join(
  import.meta.dirname,
  "../refs/astryx/packages/charts/src/index.ts",
);
if (!existsSync(ASTRYX_CHARTS))
  throw new Error(
    `parity draws Astryx's charts from ${ASTRYX_CHARTS}, which is missing. Run \`wt init\` in this checkout to link refs/.`,
  );

export default defineConfig({
  root: import.meta.dirname,
  // Its own dep cache: the site's dev server shares the default one, and each
  // server rewrites it for its own config, deleting the files the other serves.
  cacheDir: "../node_modules/.vite/parity",
  server: { host: "127.0.0.1" },
  resolve: {
    alias: { "astryx-charts-source": ASTRYX_CHARTS },
    // In a worktree `refs/` links to the main checkout, so the charts source
    // would take React, Astryx core and d3 from that checkout's packages.
    dedupe: [
      "react",
      "react-dom",
      "@astryxdesign/core",
      "@stylexjs/stylex",
      "d3-array",
      "d3-scale",
      "d3-shape",
    ],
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
