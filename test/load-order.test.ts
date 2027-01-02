import { globSync } from "node:fs";
import path from "node:path";

import { assert, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import { chromium, type Page } from "playwright";
import { createServer } from "vite";

import { recordFolders } from "./inputs.ts";

const ROOT = path.join(import.meta.dirname, "..");
const FILES = globSync(
  ["src/*.ts", "site/templates/*/index.ts", "site/showcase/**/*.ts"],
  {
    cwd: ROOT,
    exclude: ["src/*.test.ts", "src/*.d.ts"],
  },
);
const TABS = 4;

/**
 * Loads each component file, example and template first, in its own page, as an
 * app's dev server serves it. An import cycle that reads a `const` before its
 * file has run throws here. No other test sees that: the browser tests' pages
 * are bundled, and both the bundler and Vitest make the early read `undefined`.
 */
it("loads each component file, example and template on its own", async ({
  onTestFinished,
}) => {
  recordFolders("src", "site");
  const server = await createServer({
    configFile: false,
    root: ROOT,
    cacheDir: path.join(ROOT, "node_modules/.vite/load-order"),
    server: { port: 0, host: "127.0.0.1" },
    logLevel: "silent",
    // A dependency found after the first page would replace the ones it loaded.
    optimizeDeps: { entries: FILES },
    plugins: [
      stylex.vite({ dev: true, classNamePrefix: "app" }),
      {
        name: "blank-page",
        configureServer: ({ middlewares }) => {
          middlewares.use("/blank", (_req, res) => {
            res.setHeader("Content-Type", "text/html");
            res.end("<!doctype html>");
          });
        },
      },
    ],
  });
  onTestFinished(() => server.close());
  await server.listen();
  await using browser = await chromium.launch();
  const context = await browser.newContext({
    baseURL: server.resolvedUrls?.local[0] ?? "",
  });

  const errorOf = async (page: Page, file: string) => {
    await page.goto("/blank");
    // Text, since Vitest rewrites an `import()` in this file.
    return page.evaluate<string | null>(
      `import("/${file}").then(() => null, String)`,
    );
  };
  const errors: Record<string, string> = {};
  const queue = FILES.values();
  await Promise.all(
    Array.from({ length: TABS }, async () => {
      const page = await context.newPage();
      for (const file of queue) {
        const error = await errorOf(page, file);
        if (error !== null) errors[file] = error;
      }
    }),
  );
  assert.isAbove(FILES.length, 300);
  assert.deepStrictEqual(errors, {});
}, 120_000);
