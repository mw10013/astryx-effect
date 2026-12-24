import path from "node:path";

import { assert, describe, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import { chromium } from "playwright";
import { createServer } from "vite";

describe("Calendar", () => {
  it("picks a day by click and by keyboard, and a range within its span", async () => {
    const server = await createServer({
      configFile: false,
      root: path.join(import.meta.dirname, "calendar-client"),
      cacheDir: path.join(
        import.meta.dirname,
        "../node_modules/.vite/calendar",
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
      const single = page.getByTestId("single");
      const range = page.getByTestId("range");

      // A click picks the day, which then reads as selected.
      await single
        .getByRole("button", { name: "Thursday, June 12, 2025", exact: true })
        .click();
      assert.strictEqual(
        await output.textContent(),
        "date=2025-06-12 range=none",
      );
      const picked = single.getByRole("button", {
        name: "Thursday, June 12, 2025, selected",
      });
      assert.strictEqual(await picked.getAttribute("tabindex"), "0");

      // A day of another month picks nothing.
      await single
        .getByRole("button", { name: "Tuesday, July 1, 2025", exact: true })
        .click({ force: true });
      assert.strictEqual(
        await output.textContent(),
        "date=2025-06-12 range=none",
      );

      // Arrows move the focus a day and a week; Enter picks.
      await picked.focus();
      await page.keyboard.press("ArrowRight");
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("Enter");
      assert.strictEqual(
        await output.textContent(),
        "date=2025-06-20 range=none",
      );

      // PageDown moves to the next month, which the title then names.
      await page.keyboard.press("PageDown");
      await single
        .getByRole("button", { name: "Sunday, July 20, 2025", exact: true })
        .waitFor();
      assert.include(await single.textContent(), "July 2025");
      assert.isTrue(
        await single
          .getByRole("button", { name: "Sunday, July 20, 2025", exact: true })
          .evaluate((element) => element === document.activeElement),
      );

      // A range: the first press, then a day past the seven-day span, which
      // picks nothing, then one within it.
      await range
        .getByRole("button", { name: "Tuesday, June 10, 2025", exact: true })
        .click();
      const far = range.getByRole("button", {
        name: "Friday, June 20, 2025",
        exact: true,
      });
      assert.strictEqual(await far.getAttribute("aria-disabled"), "true");
      await far.click({ force: true });
      assert.strictEqual(
        await output.textContent(),
        "date=2025-06-20 range=none",
      );
      await range
        .getByRole("button", { name: "Saturday, June 14, 2025", exact: true })
        .click();
      assert.strictEqual(
        await output.textContent(),
        "date=2025-06-20 range=2025-06-10..2025-06-14",
      );
      assert.strictEqual(
        await range
          .getByRole("button", { name: "Thursday, June 12, 2025, in range" })
          .count(),
        1,
      );
    } finally {
      await browser.close();
      await server.close();
    }
  }, 60_000);

  it("clears a range's start on its second press when `minRangeSpan` refuses one day", async () => {
    const server = await createServer({
      configFile: false,
      root: path.join(import.meta.dirname, "calendar-client"),
      cacheDir: path.join(
        import.meta.dirname,
        "../node_modules/.vite/calendar",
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
      const range = page.getByTestId("range");
      const day = (name: string) =>
        range.getByRole("button", { name, exact: true });

      await day("Tuesday, June 10, 2025").click();
      await day("Tuesday, June 10, 2025, range start").click();
      assert.strictEqual(
        await output.textContent(),
        "date=2025-06-18 range=none",
      );

      // The next press starts again.
      await day("Monday, June 16, 2025").click();
      await day("Wednesday, June 18, 2025").click();
      assert.strictEqual(
        await output.textContent(),
        "date=2025-06-18 range=2025-06-16..2025-06-18",
      );
    } finally {
      await browser.close();
      await server.close();
    }
  }, 60_000);

  it("ends a one-day range on its start's second press without `minRangeSpan`", async () => {
    const server = await createServer({
      configFile: false,
      root: path.join(import.meta.dirname, "calendar-client"),
      cacheDir: path.join(
        import.meta.dirname,
        "../node_modules/.vite/calendar",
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
      const range = page.getByTestId("range");
      const day = (name: string) =>
        range.getByRole("button", { name, exact: true });

      await day("Tuesday, June 10, 2025").click();
      await day("Tuesday, June 10, 2025, range start").click();
      assert.strictEqual(
        await output.textContent(),
        "date=2025-06-18 range=2025-06-10..2025-06-10",
      );
    } finally {
      await browser.close();
      await server.close();
    }
  }, 60_000);
});
