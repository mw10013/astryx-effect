import { assert, describe, it } from "@effect/vitest";
import { chromium, firefox, webkit } from "playwright";

import { clientPages } from "./browser.ts";

for (const engine of [chromium, webkit, firefox]) {
  describe(engine.name(), () => {
    const newPage = clientPages("gestures", engine);
    it("plays each preset on insertion and skips reduced motion", async () => {
      const page = await newPage({ reducedMotion: "no-preference" });
      page.setDefaultTimeout(5000);
      await page.goto("/?part=entry");
      await page.evaluate(() => {
        document.addEventListener("animationend", (event) => {
          if (event.target instanceof HTMLElement)
            event.target.dataset.finished = event.animationName;
        });
      });
      const show = page.getByRole("button", { name: "Show examples" });
      await show.click();
      const entries = page.locator("[data-astryx-entry]");
      await page.locator("[data-finished]").nth(3).waitFor();
      assert.equal(
        new Set(
          await entries.evaluateAll((nodes) =>
            nodes.map((n) => n instanceof HTMLElement && n.dataset.finished),
          ),
        ).size,
        4,
      );
      const replay = await entries.first().evaluate((node) => {
        if (!(node instanceof HTMLElement))
          throw new TypeError("Expected HTML");
        const display = node.style.display;
        node.style.display = "none";
        node.getBoundingClientRect();
        node.style.display = display;
        return node.getAnimations().length;
      });
      assert.equal(replay, 0);
      await page.getByRole("button", { name: "Hide examples" }).click();
      await page.emulateMedia({ reducedMotion: "reduce" });
      await show.click();
      await entries.nth(3).waitFor();
      assert.deepEqual(
        await entries.evaluateAll((nodes) =>
          nodes.map((n) => getComputedStyle(n).animationName),
        ),
        ["none", "none", "none", "none"],
      );
    }, 30_000);
    it("keeps the initial status still across updates", async () => {
      const page = await newPage();
      page.setDefaultTimeout(5000);
      await page.goto("/?part=field-status&initial");
      await page.getByRole("button", { name: "Validate" }).click();
      assert.equal(
        await page
          .getByRole("alert")
          .evaluate((node) => getComputedStyle(node).animationName),
        "none",
      );
    }, 30_000);
  });
}
