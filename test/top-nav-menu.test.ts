import path from "node:path";

import { assert, describe, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import { chromium } from "playwright";
import { createServer } from "vite";

describe("TopNavMenu", () => {
  it("opens by key and by hover, moves by arrow, picks, and takes no clicks once closed", async () => {
    const server = await createServer({
      configFile: false,
      root: path.join(import.meta.dirname, "top-nav-menu-client"),
      cacheDir: path.join(
        import.meta.dirname,
        "../node_modules/.vite/top-nav-menu",
      ),
      server: { port: 0, host: "127.0.0.1" },
      logLevel: "silent",
      plugins: [stylex.vite({ dev: true, classNamePrefix: "app" })],
    });
    const browser = await chromium.launch();
    try {
      await server.listen();
      const page = await browser.newPage();
      await page.goto(server.resolvedUrls?.local[0] ?? "");
      const trigger = page.getByRole("button", { name: "Products" });
      const menu = page.getByRole("menu", { name: "Products" });
      const output = page.locator("output");
      await trigger.waitFor();
      const focused = (name: string) =>
        page
          .getByRole("menuitem", { name })
          .evaluate((element) => element === document.activeElement);

      // Enter opens the menu on its first row; ArrowDown moves; Escape
      // closes it and gives focus back to the trigger.
      await trigger.focus();
      await page.keyboard.press("Enter");
      await menu.waitFor();
      assert.strictEqual(await trigger.getAttribute("aria-expanded"), "true");
      await page.waitForFunction(
        () => document.activeElement?.textContent === "Analytics",
      );
      await page.keyboard.press("ArrowDown");
      assert.isTrue(await focused("Messaging"));
      await page.keyboard.press("Escape");
      await menu.waitFor({ state: "hidden" });
      assert.isTrue(
        await trigger.evaluate((element) => element === document.activeElement),
      );

      // The closed menu takes no clicks: the button under it gets them.
      await page.getByRole("button", { name: "Under" }).click({
        position: { x: 40, y: 20 },
      });
      await page.waitForFunction(() =>
        document.querySelector("output")?.textContent?.endsWith("under=1"),
      );

      // Resting the pointer on the trigger opens it; picking a row without
      // a link emits `Picked` with its title and closes the menu.
      await trigger.hover();
      await menu.waitFor();
      await page.getByRole("menuitem", { name: "Security" }).click();
      await menu.waitFor({ state: "hidden" });
      assert.strictEqual(await output.textContent(), "picked=Security under=1");

      // Typing a row's first letter moves to it.
      await trigger.focus();
      await page.keyboard.press("Enter");
      await menu.waitFor();
      await page.keyboard.press("m");
      assert.isTrue(await focused("Messaging"));
    } finally {
      await browser.close();
      await server.close();
    }
  }, 60_000);
});
