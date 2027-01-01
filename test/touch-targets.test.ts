import { assert, describe, it } from "@effect/vitest";
import { chromium, firefox, webkit } from "playwright";

import { clientPages } from "./browser.ts";

for (const engine of [chromium, webkit, firefox]) {
  for (const [fixture, role, name] of [
    ["info-tip", "button", "More information"],
    ["segmented-control", "radio", "Last month"],
    ["item", "link", "Profile"],
  ] as const) {
    describe(`${engine.name()} ${fixture}`, () => {
      const newPage = clientPages(fixture, engine);

      it("accepts a touch 21px from the center", async () => {
        const page = await newPage({ hasTouch: true });
        await page.goto("/");
        const target = page.getByRole(role, { name, exact: true });
        await target.waitFor();
        await page.locator("body").evaluate((body) => {
          body.style.padding = "60px";
        });
        const point = await target.evaluate((node) => {
          const box = (node.closest("li") ?? node).getBoundingClientRect();
          const x = box.x + box.width / 2;
          const y = box.y + box.height / 2 + (node.closest("li") ? -21 : 21);
          return {
            x,
            y,
            hit: node.contains(document.elementFromPoint(x, y)),
            height: box.height,
            coarse: matchMedia("(pointer: coarse)").matches,
          };
        });
        assert.isTrue(point.hit, JSON.stringify(point));
        await page.touchscreen.tap(point.x, point.y);
        if (role === "link") assert.isTrue(page.url().endsWith("#profile"));
        else
          assert.strictEqual(
            await target.getAttribute(
              role === "button" ? "aria-expanded" : "aria-checked",
            ),
            "true",
          );
      }, 60_000);
    });
  }
}
