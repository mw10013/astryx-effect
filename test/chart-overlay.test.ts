import { assert, describe, it } from "@effect/vitest";
import { chromium, firefox, webkit } from "playwright";

import { clientPages } from "./browser.ts";

for (const engine of [chromium, webkit, firefox]) {
  describe(engine.name(), () => {
    const newPage = clientPages("chart-overlay", engine);
    it("keeps the profit overlay on the active points as the chart resizes", async () => {
      const page = await newPage();
      page.setDefaultTimeout(5000);
      await page.goto("/");
      const chart = page.locator("svg[tabindex]");
      const line = chart.locator("[data-profit]");
      await chart.press("Home");
      await page.getByRole("tooltip").getByText("Jan profit: $14").waitFor();
      await line.waitFor({ state: "attached" });
      const january = Number(await line.getAttribute("x1"));
      await chart.press("ArrowRight");
      await page.getByRole("tooltip").getByText("Feb profit: $18").waitFor();
      const february = Number(await line.getAttribute("x1"));
      assert.isAbove(february, january);
      await page.setViewportSize({ width: 480, height: 640 });
      await page.waitForFunction(
        (before) =>
          Number(document.querySelector("[data-profit]")?.getAttribute("x1")) <
          before,
        february,
        { timeout: 5000 },
      );
      const dots = chart.locator('circle[pointer-events="none"]');
      for (const i of [0, 1]) {
        assert.equal(
          await line.getAttribute(`x${String(i + 1)}`),
          await dots.nth(i).getAttribute("cx"),
        );
        assert.equal(
          await line.getAttribute(`y${String(i + 1)}`),
          await dots.nth(i).getAttribute("cy"),
        );
      }
      await chart.press("Escape");
      await line.waitFor({ state: "detached" });
    }, 30_000);
  });
}
