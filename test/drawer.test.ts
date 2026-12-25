import path from "node:path";

import { afterAll, assert, beforeAll, describe, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import { type Browser, chromium, type Page } from "playwright";
import { createServer, type ViteDevServer } from "vite";

describe("Drawer", () => {
  let server: ViteDevServer;
  let browser: Browser;

  beforeAll(async () => {
    server = await createServer({
      configFile: false,
      root: path.join(import.meta.dirname, "drawer-client"),
      cacheDir: path.join(import.meta.dirname, "../node_modules/.vite/drawer"),
      server: { port: 0, host: "127.0.0.1" },
      logLevel: "silent",
      plugins: [stylex.vite({ dev: true, classNamePrefix: "app" })],
    });
    await server.listen();
    browser = await chromium.launch();
  }, 60_000);

  afterAll(async () => {
    await browser.close();
    await server.close();
  });

  const onPage = async (run: (page: Page) => Promise<void>) => {
    const page = await browser.newPage();
    try {
      page.setDefaultTimeout(10_000);
      await page.goto(server.resolvedUrls?.local[0] ?? "");
      await run(page);
    } finally {
      await page.close();
    }
  };

  it(
    "opens named by its header's title, keeps a mouse drag for the text, and closes",
    () =>
      onPage(async (page) => {
        const trigger = page.getByRole("button", { name: "Show details" });
        await trigger.click();
        const drawer = page.getByRole("dialog", {
          name: "Ada Lovelace",
          exact: true,
        });
        await drawer.waitFor();
        await page.waitForFunction(() => {
          const popup = document.querySelector("[role=dialog]");
          return (
            popup !== null &&
            popup.getAnimations().length === 0 &&
            popup.getBoundingClientRect().right === innerWidth
          );
        });

        const text = drawer.getByText("Joined the analytical engine");
        const box = await text.boundingBox();
        const x = (box?.x ?? 0) + 1;
        const y = (box?.y ?? 0) + (box?.height ?? 0) / 2;
        await page.mouse.move(x, y);
        await page.mouse.down();
        await page.mouse.move(x + 300, y, { steps: 10 });
        await page.mouse.up();
        assert.include(
          await page.evaluate(() => String(getSelection())),
          "analytical",
        );
        await page.waitForTimeout(300);
        assert.isTrue(await drawer.isVisible(), "the drag closed the drawer");

        await drawer.getByRole("button", { name: "Close" }).click();
        await drawer.waitFor({ state: "detached" });
        assert.isTrue(
          await trigger.evaluate((el) => el === document.activeElement),
        );
      }),
    60_000,
  );

  it(
    "leaves the page usable with modal: false",
    () =>
      onPage(async (page) => {
        await page.getByRole("button", { name: "Show help" }).click();
        const drawer = page.getByRole("dialog", { name: "Help", exact: true });
        await drawer.waitFor();
        await page.getByRole("button", { name: "Count" }).click();
        await page.getByText("count=1").waitFor();
        assert.isTrue(await drawer.isVisible());
        await page.keyboard.press("Escape");
        await drawer.waitFor({ state: "detached" });
      }),
    60_000,
  );
});
