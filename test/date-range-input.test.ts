import path from "node:path";

import { assert, describe, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import { chromium } from "playwright";
import { createServer } from "vite";

describe("DateRangeInput", () => {
  it("picks a range from its popover by pointer, keyboard and preset, and its closed popover takes no clicks", async () => {
    const server = await createServer({
      configFile: false,
      root: path.join(import.meta.dirname, "date-range-input-client"),
      cacheDir: path.join(
        import.meta.dirname,
        "../node_modules/.vite/date-range-input",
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
      const output = page.locator("output");
      await output.waitFor();
      const trigger = page.getByRole("button", { name: /^Trip dates: /u });
      const dialog = page.getByRole("dialog", { name: "Choose date range" });
      const below = page.getByRole("button", { name: "Below" });
      // Waits for focus to reach the control the label or text names.
      const focusOn = (label: string) =>
        page.waitForFunction(
          (name) =>
            (document.activeElement?.getAttribute("aria-label") ??
              document.activeElement?.textContent) === name,
          label,
          { timeout: 2000 },
        );

      // The closed popover takes no clicks: the button under it gets them.
      await below.click({ timeout: 2000 });
      assert.strictEqual(await output.textContent(), "range=none below=1");
      assert.strictEqual(
        await trigger.getAttribute("aria-label"),
        "Trip dates: Select date range",
      );

      // Two clicks pick the range's ends and close the popover.
      await trigger.click();
      await dialog.waitFor();
      await dialog
        .getByRole("button", { name: "Tuesday, June 10, 2025", exact: true })
        .click();
      await dialog
        .getByRole("button", { name: "Thursday, June 19, 2025", exact: true })
        .click();
      assert.strictEqual(
        await output.textContent(),
        "range=2025-06-10..2025-06-19 below=1",
      );
      await dialog.waitFor({ state: "hidden" });
      assert.strictEqual(
        await trigger.getAttribute("aria-label"),
        "Trip dates: Jun 10 – Jun 19",
      );
      await below.click({ timeout: 2000 });
      assert.strictEqual(
        await output.textContent(),
        "range=2025-06-10..2025-06-19 below=2",
      );

      // From the keyboard: Enter opens it on its first control, the
      // preset; Tab passes the month buttons to the range's first day, the
      // arrows move, Enter picks each end, the later first, and focus comes
      // back.
      await trigger.focus();
      await page.keyboard.press("Enter");
      await dialog.waitFor();
      await focusOn("Last 7 days");
      for (const _ of [0, 1, 2]) await page.keyboard.press("Tab");
      await focusOn("Tuesday, June 10, 2025, range start");
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("ArrowRight");
      await focusOn("Wednesday, June 18, 2025, in range");
      await page.keyboard.press("Enter");
      // While a pick is under way, the committed range leaves the labels.
      await page.keyboard.press("ArrowUp");
      await focusOn("Wednesday, June 11, 2025");
      await page.keyboard.press("Enter");
      assert.strictEqual(
        await output.textContent(),
        "range=2025-06-11..2025-06-18 below=2",
      );
      await dialog.waitFor({ state: "hidden" });
      await focusOn("Trip dates: Jun 11 – Jun 18");

      // Escape closes it without picking.
      await page.keyboard.press("Enter");
      await dialog.waitFor();
      await page.keyboard.press("Escape");
      await dialog.waitFor({ state: "hidden" });
      assert.strictEqual(
        await output.textContent(),
        "range=2025-06-11..2025-06-18 below=2",
      );

      // A preset picks its range.
      await trigger.click();
      await dialog.waitFor();
      await dialog.getByRole("button", { name: "Last 7 days" }).click();
      assert.strictEqual(
        await output.textContent(),
        "range=2025-06-14..2025-06-20 below=2",
      );
      await dialog.waitFor({ state: "hidden" });

      const clear = page.getByRole("button", { name: "Clear Trip dates" });
      const hasFocus = () =>
        trigger.evaluate((element) => element === document.activeElement);
      await clear.press("Enter");
      assert.strictEqual(await output.textContent(), "range=none below=2");
      assert.isTrue(await hasFocus());
      await trigger.click();
      await dialog.getByRole("button", { name: "Last 7 days" }).click();
      await dialog.waitFor({ state: "hidden" });
      await clear.click();
      assert.strictEqual(await output.textContent(), "range=none below=2");
      assert.isTrue(await hasFocus());
    } finally {
      await browser.close();
      await server.close();
    }
  }, 60_000);

  it("opens on the first day `dateConstraints` allows, and picks no day it refuses", async () => {
    const server = await createServer({
      configFile: false,
      root: path.join(import.meta.dirname, "date-range-input-client"),
      cacheDir: path.join(
        import.meta.dirname,
        "../node_modules/.vite/date-range-input",
      ),
      server: { port: 0, host: "127.0.0.1" },
      logLevel: "silent",
      plugins: [stylex.vite({ dev: true, classNamePrefix: "app" })],
    });
    const browser = await chromium.launch();
    try {
      await server.listen();
      const page = await browser.newPage();
      await page.goto(`${server.resolvedUrls?.local[0] ?? ""}?weekdays`);
      const output = page.locator("output");
      await output.waitFor();
      const dialog = page.getByRole("dialog");
      const focusOn = (label: string) =>
        page.waitForFunction(
          (name) => document.activeElement?.getAttribute("aria-label") === name,
          label,
          { timeout: 2000 },
        );

      await page.getByRole("button", { name: /^Trip dates/u }).focus();
      await page.keyboard.press("Enter");
      await dialog.waitFor();
      const day = (name: string) =>
        dialog.getByRole("button", { name, exact: true });
      await day("Next month").focus();
      await page.keyboard.press("Tab");
      await focusOn("Monday, June 2, 2025");
      await page.keyboard.press("ArrowLeft");
      await focusOn("Sunday, June 1, 2025");
      await page.keyboard.press("Enter");
      await focusOn("Sunday, June 1, 2025");

      await day("Wednesday, June 4, 2025").click();
      for (const refused of [
        "Saturday, June 7, 2025",
        "Monday, June 9, 2025",
        "Thursday, July 17, 2025",
      ]) {
        await dialog
          .locator(`button[aria-disabled="true"][aria-label="${refused}"]`)
          .waitFor({ timeout: 2000 });
        await day(refused).click({ force: true });
        assert.strictEqual(await output.textContent(), "range=none below=0");
      }

      await day("Friday, June 6, 2025").focus();
      await page.keyboard.press("Escape");
      await dialog
        .locator(
          'button:not([aria-disabled])[aria-label="Monday, June 9, 2025"]',
        )
        .waitFor({ timeout: 2000 });
      await day("Monday, June 9, 2025").click();
      await day("Friday, June 13, 2025").click();
      assert.strictEqual(
        await output.textContent(),
        "range=2025-06-09..2025-06-13 below=0",
      );
    } finally {
      await browser.close();
      await server.close();
    }
  }, 60_000);

  it("clears the start on its second press when `minRangeSpan` refuses one day", async () => {
    const server = await createServer({
      configFile: false,
      root: path.join(import.meta.dirname, "date-range-input-client"),
      cacheDir: path.join(
        import.meta.dirname,
        "../node_modules/.vite/date-range-input",
      ),
      server: { port: 0, host: "127.0.0.1" },
      logLevel: "silent",
      plugins: [stylex.vite({ dev: true, classNamePrefix: "app" })],
    });
    const browser = await chromium.launch();
    try {
      await server.listen();
      const page = await browser.newPage();
      await page.goto(`${server.resolvedUrls?.local[0] ?? ""}?minspan`);
      const output = page.locator("output");
      await output.waitFor();
      const dialog = page.getByRole("dialog", { name: "Choose date range" });
      const day = (name: string) =>
        dialog.getByRole("button", { name, exact: true });

      await page.getByRole("button", { name: /^Trip dates: /u }).click();
      await day("Tuesday, June 10, 2025").click();
      await day("Tuesday, June 10, 2025, range start").click();
      assert.strictEqual(await output.textContent(), "range=none below=0");
      assert.isTrue(await dialog.isVisible());
      await day("Monday, June 16, 2025").click();
      await day("Tuesday, June 17, 2025").click();
      assert.strictEqual(
        await output.textContent(),
        "range=2025-06-16..2025-06-17 below=0",
      );
    } finally {
      await browser.close();
      await server.close();
    }
  }, 60_000);

  it("reopens on the range's start", async () => {
    const server = await createServer({
      configFile: false,
      root: path.join(import.meta.dirname, "date-range-input-client"),
      cacheDir: path.join(
        import.meta.dirname,
        "../node_modules/.vite/date-range-input",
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
      const output = page.locator("output");
      await output.waitFor();
      const trigger = page.getByRole("button", { name: /^Trip dates: /u });
      const dialog = page.getByRole("dialog", { name: "Choose date range" });
      const day = (name: string) =>
        dialog.getByRole("button", { name, exact: true });

      await trigger.click();
      await day("Tuesday, June 10, 2025").click();
      await day("Thursday, June 19, 2025").click();
      await dialog.waitFor({ state: "hidden" });
      await trigger.click();
      await day("Monday, June 23, 2025").focus();
      await page.keyboard.press("Escape");
      await dialog.waitFor({ state: "hidden" });

      await trigger.click();
      await dialog.waitFor();
      assert.strictEqual(
        await dialog
          .locator('[role="grid"] [tabindex="0"]')
          .getAttribute("aria-label"),
        "Tuesday, June 10, 2025, range start",
      );

      await page.keyboard.press("Escape");
      await dialog.waitFor({ state: "hidden" });
      for (const showNextMonth of [
        async () => {
          await dialog
            .getByRole("grid", { name: "July 2025" })
            .getByRole("button", { name: "Thursday, July 10, 2025" })
            .focus();
          await page.keyboard.press("PageDown");
        },
        () => dialog.getByRole("button", { name: "Next month" }).click(),
      ]) {
        await trigger.click();
        await showNextMonth();
        await dialog.getByRole("grid", { name: "August 2025" }).waitFor();
        await page.keyboard.press("Escape");
        await dialog.waitFor({ state: "hidden" });

        await trigger.click();
        await page.waitForFunction(
          () => document.activeElement?.closest("[role=dialog]") !== null,
          undefined,
          { timeout: 2000 },
        );
        await page.keyboard.press("Tab");
        await page.keyboard.press("Tab");
        await page.keyboard.press("Tab");
        await page.keyboard.press("ArrowRight");
        await page.waitForTimeout(200);
        assert.strictEqual(
          await page.evaluate(() =>
            document.activeElement?.getAttribute("aria-label"),
          ),
          "Wednesday, June 11, 2025, in range",
        );
        await page.keyboard.press("Escape");
        await dialog.waitFor({ state: "hidden" });
      }
    } finally {
      await browser.close();
      await server.close();
    }
  }, 60_000);
});
