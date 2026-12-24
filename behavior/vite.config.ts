import stylex from "@stylexjs/unplugin";
import { defineConfig, type PluginOption } from "vite-plus";

export default defineConfig({
  root: import.meta.dirname,
  cacheDir: "../node_modules/.vite/behavior",
  // Effect UI reports a broken view, such as two rows with one key, only in
  // development, and the `alive` rule reads those errors. The package picks
  // its checks by this condition, and React by the variable.
  resolve: { conditions: ["development", "browser", "module", "import"] },
  define: { "process.env.NODE_ENV": JSON.stringify("development") },
  plugins: [
    stylex.vite({
      dev: false,
      debug: false,
      classNamePrefix: "app",
      useCSSLayers: { prefix: "app" },
    }) as PluginOption,
  ],
});
