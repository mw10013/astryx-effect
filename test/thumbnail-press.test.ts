import { assert, describe, it } from "@effect/vitest";
import { chromium, firefox, webkit } from "playwright";

import { clientPages } from "./browser.ts";

for (const engine of [chromium, webkit, firefox]) {
  describe(engine.name(), () => {
    const newPage = clientPages("thumbnail-press", engine);
    it("paints the picture on Open alone and clears the paint on cancellation", async () => {
      const page = await newPage({ hasTouch: true });
      page.setDefaultTimeout(5000);
      await page.goto("/");
      const open = page.getByRole("button", { name: /^Open dusk/u });
      const remove = page.getByRole("button", { name: /^Remove dusk/u });
      const surface = page
        .locator(".astryx-thumbnail > div")
        .filter({ has: open });
      const paint = () =>
        surface.evaluate(
          (node) => getComputedStyle(node, "::after").backgroundImage,
        );
      const touch = { pointerType: "touch", isPrimary: true, pointerId: 1 };
      await open.dispatchEvent("pointerdown", touch);
      await surface.and(page.locator('[data-astryx-press="on"]')).waitFor();
      assert.notEqual(await paint(), "none");
      await open.dispatchEvent("pointercancel", touch);
      await page
        .locator(".astryx-thumbnail [data-astryx-press]")
        .waitFor({ state: "detached" });
      assert.equal(await paint(), "none");
      const point = await remove.evaluate((node) => {
        const rect = node.getBoundingClientRect();
        return {
          clientX: rect.x + rect.width / 2,
          clientY: rect.y + rect.height / 2,
        };
      });
      await remove.dispatchEvent("pointerdown", { ...touch, ...point });
      await remove.and(page.locator('[data-astryx-press="on"]')).waitFor();
      assert.equal(await paint(), "none");
      await remove.dispatchEvent("pointercancel", touch);
      await remove.tap();
      await open.waitFor({ state: "detached" });
      await page.getByText("Nothing opened").waitFor();
      await page
        .getByRole("button", { name: /^Open meadow/u })
        .tap({ position: { x: 12, y: 45 } });
      await page.getByText("Opened meadow.png").waitFor();
    }, 30_000);
  });
}
