import path from "node:path";

import { assert, describe, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import { chromium } from "playwright";
import { createServer } from "vite";

describe("AppShell at a phone's width", () => {
  // Astryx draws the menu button in its own bar without a top nav, and in a
  // top nav only through its TopNav's phone bar.
  it("puts the menu button in its own bar, or after a top nav given as a function", async () => {
    const server = await createServer({
      configFile: false,
      root: path.join(import.meta.dirname, "app-shell-client"),
      cacheDir: path.join(
        import.meta.dirname,
        "../node_modules/.vite/app-shell",
      ),
      server: { port: 0, host: "127.0.0.1" },
      logLevel: "silent",
      plugins: [stylex.vite({ dev: true, classNamePrefix: "app" })],
    });
    const browser = await chromium.launch();
    try {
      await server.listen();
      const page = await browser.newPage({
        viewport: { width: 375, height: 640 },
      });
      const menuButtons = async (query: string) => {
        await page.goto(`${server.resolvedUrls?.local[0] ?? ""}${query}`);
        await page.getByRole("main").waitFor();
        // The shell reads the width after it mounts.
        await page.waitForFunction(
          () =>
            !document.querySelector(
              '[role="navigation"][aria-label="Side navigation"]',
            ),
        );
        return page.getByRole("button", { name: "Open navigation" }).count();
      };
      assert.deepStrictEqual(
        {
          none: await menuButtons(""),
          content: await menuButtons("?topNav=content"),
          function: await menuButtons("?topNav=function"),
        },
        { none: 1, content: 0, function: 1 },
      );
    } finally {
      await browser.close();
      await server.close();
    }
  }, 60_000);
});
