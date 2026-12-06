import path from "node:path";

import { assert, describe, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import { chromium } from "playwright";
import { createServer } from "vite";

describe("ScrollableArea", () => {
  it("joins the tab order only while it overflows, and scrolls by key and by its thumb", async () => {
    const server = await createServer({
      configFile: false,
      root: path.join(import.meta.dirname, "scrollable-area-client"),
      cacheDir: path.join(
        import.meta.dirname,
        "../node_modules/.vite/scrollable-area",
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
      const long = page.getByRole("group", { name: "Long" });
      await long.waitFor();

      // Tab goes from the button into the long area, past the short one.
      await page.getByRole("button", { name: "Before" }).focus();
      await page.keyboard.press("Tab");
      assert.isTrue(
        await long.evaluate((element) => element === document.activeElement),
      );
      await page.keyboard.press("Tab");
      assert.isTrue(
        await page
          .getByRole("button", { name: "After" })
          .evaluate((element) => element === document.activeElement),
      );

      // The arrow keys scroll the focused area.
      await long.focus();
      await page.keyboard.press("PageDown");
      await page.waitForFunction(
        () =>
          (document.querySelector('[aria-label="Long"]')?.scrollTop ?? 0) > 0,
      );

      // Dragging the thumb to the track's end scrolls to the end.
      await long.evaluate((element) => {
        element.scrollTop = 0;
      });
      const thumb = page.locator("[data-scroll-area-thumb-y]").first();
      const box = await thumb.boundingBox();
      assert.isNotNull(box);
      if (box !== null) {
        await page.mouse.move(box.x + box.width / 2, box.y + 2);
        await page.mouse.down();
        await page.mouse.move(box.x + box.width / 2, box.y + 200, {
          steps: 5,
        });
        await page.mouse.up();
      }
      const atEnd = await long.evaluate(
        (element) =>
          element.scrollTop + element.clientHeight >= element.scrollHeight - 1,
      );
      assert.isTrue(atEnd);
    } finally {
      await browser.close();
      await server.close();
    }
  }, 60_000);
});
