/**
 * The docs site: one page per component, drawn with this repo's components.
 * `vp run dev` serves it under rigging; `HtmlServerVite` renders each page
 * on the server from `entry.server.ts`.
 */
import { serverEndpoint } from "@mw10013/rigging/core/server-endpoint";
import stylex from "@stylexjs/unplugin";
import * as HtmlServerVite from "effect/ui/html/HtmlServerVite";
import { defineConfig, type PluginOption } from "vite-plus";

export default defineConfig(({ command, isPreview }) => {
  if (
    command === "serve" &&
    isPreview === false &&
    process.env.VITEST !== "true" &&
    process.env.VP_RUN !== "1"
  ) {
    throw new Error("Use `vp run dev` to start the docs site.");
  }

  return {
    root: import.meta.dirname,
    server: {
      host: "127.0.0.1",
      watch: { ignored: ["**/.test-results/**"] },
    },
    plugins: [
      stylex.vite({
        dev: process.env.NODE_ENV !== "production",
        // Debug keys (`color-k<hash>`) differ from the keys Astryx was built
        // with, so `stylex.props` would keep a port's rule beside the Astryx
        // rule that should replace it, and the `app` layer would win.
        debug: false,
        // astryx.css names its classes x<hash>; app classes that share a
        // name would duplicate Astryx's rules outside its layers.
        classNamePrefix: "app",
        // Nests app rules in `@layer app.priorityN`; styles.css orders `app`
        // below astryx-theme so the theme's component overrides win.
        useCSSLayers: { prefix: "app" },
      }) as PluginOption,
      serverEndpoint(),
      HtmlServerVite.plugin({ entry: "/entry.server.ts" }) as PluginOption,
    ],
  };
});
