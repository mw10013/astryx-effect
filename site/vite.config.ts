/**
 * The docs site: one page per component, drawn with this repo's components.
 * `vp run dev` serves it under rigging; `HtmlServerVite` renders each page
 * on the server from `entry.server.ts`, and `DevToolsVite` runs the Effect UI
 * DevTools server and overlay that `vp run inspect` reads.
 */
import { DevToolsVite } from "@effect/ui-devtools/node";
import { serverEndpoint } from "@mw10013/rigging/core/server-endpoint";
import * as Effect from "effect/Effect";
import * as HtmlServerVite from "effect/ui/html/HtmlServerVite";
import { defineConfig, type PluginOption } from "vite-plus";

import { astryxEffect } from "#astryx-effect/vite.js";
import { devtoolsPort } from "#scripts/lib/dev-serve.ts";

export default defineConfig(async ({ command, isPreview }) => {
  if (
    command === "serve" &&
    isPreview === false &&
    process.env.VITEST !== "true" &&
    process.env.VP_RUN !== "1"
  ) {
    throw new Error("Use `vp run dev` to start the docs site.");
  }

  // Builds, previews and Vitest skip DevTools: only `vp run dev` serves it.
  const serving =
    command === "serve" && isPreview === false && process.env.VITEST !== "true";

  return {
    root: import.meta.dirname,
    server: {
      host: "127.0.0.1",
      watch: { ignored: ["**/.test-results/**"] },
    },
    plugins: [
      astryxEffect(),
      serverEndpoint(),
      HtmlServerVite.plugin({ entry: "/entry.server.ts" }) as PluginOption,
      ...(serving
        ? [
            DevToolsVite.plugin({
              port: await Effect.runPromise(devtoolsPort(import.meta.dirname)),
              dispatch: true,
            }) as PluginOption,
          ]
        : []),
    ],
  };
});
