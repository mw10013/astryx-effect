import { assert, describe, it } from "@effect/vitest";
import { chromium, firefox, webkit } from "playwright";

import { clientPages } from "./browser.ts";

for (const engine of [chromium, webkit, firefox]) {
  describe(engine.name(), () => {
    const rangePage = clientPages("date-range-input", engine);
    const chartPage = clientPages("chart-axis-tooltip", engine);
    it("shows the Persian year when it differs from today and selects UTC dates", async () => {
      const page = await rangePage();
      page.setDefaultTimeout(5000);
      await page.goto("/?persian");
      const field = page.getByRole("button", { name: /^Trip dates: /u });
      await field.click();
      assert.include(await field.getAttribute("aria-label"), "1404");
      const dialog = page.getByRole("dialog");
      await dialog.getByRole("button", { name: /Shahrivar 4,/u }).click();
      await dialog
        .getByRole("status")
        .filter({ hasText: "Shahrivar 4" })
        .waitFor();
      await dialog.getByRole("button", { name: /Shahrivar 5,/u }).click();
      await page.getByText("range=2025-08-26..2025-08-27").waitFor();
      await page
        .getByRole("status")
        .filter({ hasText: /Shahrivar 4.*Shahrivar 5/u })
        .waitFor();
    }, 30_000);
    it("inherits Persian dates unless the field requests Gregorian", async () => {
      const page = await rangePage();
      page.setDefaultTimeout(5000);
      await page.goto("/?scoped");
      await page
        .getByRole("button", { name: /^Inherited: Mordad 14.*Mordad 16/u })
        .waitFor();
      await page
        .getByRole("button", { name: /^Override: Aug 5.*Aug 7/u })
        .waitFor();
    }, 30_000);
    it("uses the scoped calendar for chart ticks, table, tooltip and keyboard announcements", async () => {
      const page = await chartPage();
      page.setDefaultTimeout(5000);
      await page.goto("/?persian");
      await page
        .locator("svg text")
        .filter({ hasText: "Bahman" })
        .first()
        .waitFor();
      assert.include(await page.locator("table").textContent(), "Bahman 11");
      await page.locator("svg[tabindex]").press("ArrowRight");
      await page
        .locator('[aria-live="polite"]')
        .filter({ hasText: "Bahman 11" })
        .waitFor();
      await page
        .locator('[role="tooltip"]')
        .filter({ hasText: "Bahman 11" })
        .waitFor();
    }, 30_000);
  });
}
