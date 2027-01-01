import { assert, describe, it } from "@effect/vitest";
import { chromium, firefox, webkit } from "playwright";

import { clientPages } from "./browser.ts";

for (const engine of [chromium, webkit, firefox]) {
  describe(engine.name(), () => {
    const newPage = clientPages("chart-axis-tooltip", engine);
    it("shows the full weekday over the shortened tick on hover and tap", async () => {
      const page = await newPage({ hasTouch: true });
      page.setDefaultTimeout(5000);
      await page.goto("/");
      const tick = page.locator("svg text").filter({ hasText: "Mon…" });
      const tip = page.locator(".astryx-tooltip").filter({ hasText: "Monday" });
      await tick.hover();
      await tip.waitFor();
      const label = await tick.boundingBox();
      const popup = await tip.boundingBox();
      assert.isNotNull(label);
      assert.isNotNull(popup);
      if (label && popup)
        assert.closeTo(popup.x + popup.width / 2, label.x + label.width / 2, 2);
      await page.mouse.move(0, 0);
      await tip.waitFor({ state: "hidden" });
      await tick.tap();
      await tip.waitFor();
      await tick.tap();
      await tip.waitFor({ state: "hidden" });
      await tick.dispatchEvent("pointerdown", { pointerType: "pen" });
      await tick.dispatchEvent("click", { detail: 1 });
      await tip.waitFor();
      await page.keyboard.press("Escape");
      await tip.waitFor({ state: "hidden" });
    }, 30_000);
  });
}
