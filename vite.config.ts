import { lint } from "@mw10013/rigging/core/lint/rules";
import stylex from "@stylexjs/unplugin";
import { defineConfig, type PluginOption } from "vite-plus";

export default defineConfig({
  fmt: { printWidth: 80, sortImports: true },
  lint: {
    ...lint,
    ignorePatterns: [
      "refs/",
      "node_modules/",
      ".parity/",
      ".cache/",
      "site/dist/",
    ],
  },
  // The components style with StyleX, whose `create` throws unless compiled.
  plugins: [stylex.vite({ dev: true, classNamePrefix: "app" }) as PluginOption],
  test: {
    clearMocks: false,
    include: ["src/**/*.test.ts", "test/**/*.test.ts"],
    environment: "node",
    testTimeout: 15_000,
  },
});
