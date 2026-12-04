/**
 * Serves the two parity pages, `astryx.html` and `effect.html`, for
 * `scripts/parity.ts` and `scripts/parity-behavior.ts`, and `gallery.html`,
 * which draws both sides live, for `scripts/parity-gallery.ts`. It is apart
 * from the app's vite.config.ts, so the app's dev server stays as it is.
 */
import stylex from "@stylexjs/unplugin";
import { defineConfig, type PluginOption } from "vite-plus";

export default defineConfig({
  root: import.meta.dirname,
  server: { host: "127.0.0.1" },
  plugins: [
    // The app's StyleX options (vite.config.ts), so the port's own rules sit
    // in the same layer as in the app.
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
