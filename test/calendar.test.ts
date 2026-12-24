import path from "node:path";

import { assert, describe, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import { chromium } from "playwright";
import { createServer } from "vite";

describe("Calendar", () => {
  it("picks a day, a day of the next month and a range, and no day `dateConstraints` refuses", async () => {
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
      const picks = async (
        calendar: "single" | "range",
        day: string,
        text: string,
      ) => {
        await page
          .getByTestId(calendar)
          .getByRole("button", { name: day, exact: true })
          .click({ force: true });
        assert.strictEqual(await output.textContent(), text);
      };

      await picks(
        "single",
        "Thursday, June 12, 2025",
        "date=2025-06-12 range=none",
      );
      await page.keyboard.press("ArrowRight");
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("Enter");
      assert.strictEqual(
        await output.textContent(),
        "date=2025-06-20 range=none",
      );
      await picks(
        "single",
        "Tuesday, July 1, 2025",
        "date=2025-07-01 range=none",
      );

      // Saturday is refused, so Tuesday is still the range's first press.
      await picks(
        "range",
        "Tuesday, June 17, 2025",
        "date=2025-07-01 range=none",
      );
      await picks(
        "range",
        "Saturday, June 14, 2025",
        "date=2025-07-01 range=none",
      );
      await picks(
        "range",
        "Tuesday, June 10, 2025",
        "date=2025-07-01 range=2025-06-10..2025-06-17",
      );
    } finally {
      await browser.close();
      await server.close();
    }
  }, 60_000);
});
