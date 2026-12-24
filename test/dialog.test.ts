import path from "node:path";

import { assert, describe, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import { chromium, type Page } from "playwright";
import { createServer } from "vite";

const onPage = async (run: (page: Page) => Promise<void>) => {
  const server = await createServer({
    configFile: false,
    root: path.join(import.meta.dirname, "dialog-client"),
    cacheDir: path.join(import.meta.dirname, "../node_modules/.vite/dialog"),
    server: { port: 0, host: "127.0.0.1" },
    logLevel: "silent",
    plugins: [stylex.vite({ dev: true, classNamePrefix: "app" })],
  });
  const browser = await chromium.launch();
  try {
    await server.listen();
    const page = await browser.newPage();
    page.setDefaultTimeout(10_000);
    await page.goto(server.resolvedUrls?.local[0] ?? "");
    await run(page);
  } finally {
    await browser.close();
    await server.close();
  }
};

describe("Dialog", () => {
  it(
    "is named by its header, refuses a press outside, and closes by its Close button",
    () =>
      onPage(async (page) => {
        const dialog = page.getByRole("dialog", {
          name: "Rename",
          exact: true,
        });
        await dialog.waitFor();
        await page.mouse.click(5, 5);
        await page.waitForTimeout(300);
        assert.isTrue(await dialog.isVisible(), "the press closed the dialog");
        await dialog.getByRole("button", { name: "Close" }).click();
        await dialog.waitFor({ state: "detached" });
      }),
    60_000,
  );
});
