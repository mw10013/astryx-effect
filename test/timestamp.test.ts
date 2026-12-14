import path from "node:path";

import { assert, describe, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import { chromium } from "playwright";
import { createServer } from "vite";

const FULL_DATE = "February 19, 2026 at 5:00:00 PM UTC";

describe("Timestamp", () => {
  it("opens its card with the full date on hover and on keyboard focus, and copies it", async () => {
    const server = await createServer({
      configFile: false,
      root: path.join(import.meta.dirname, "timestamp-client"),
      cacheDir: path.join(
        import.meta.dirname,
        "../node_modules/.vite/timestamp",
      ),
      server: { port: 0, host: "127.0.0.1" },
      logLevel: "silent",
      plugins: [stylex.vite({ dev: true, classNamePrefix: "app" })],
    });
    const browser = await chromium.launch();
    try {
      await server.listen();
      const context = await browser.newContext({ timezoneId: "UTC" });
      await context.grantPermissions(["clipboard-read", "clipboard-write"]);
      const page = await context.newPage();
      await page.goto(server.resolvedUrls?.local[0] ?? "");
      const time = page.getByText("2 hours ago", { exact: true });
      await time.waitFor();
      const fullDate = page.getByText(FULL_DATE, { exact: true });
      assert.isFalse(await fullDate.isVisible());

      await time.hover();
      await fullDate.waitFor({ state: "visible" });
      await page.mouse.move(0, 0);
      await fullDate.waitFor({ state: "hidden" });

      // From the keyboard: Tab from the button before it lands on the time.
      await page.getByRole("button", { name: "Before" }).focus();
      await page.keyboard.press("Tab");
      assert.isTrue(
        await page.evaluate(
          () => document.activeElement?.querySelector("time") !== null,
        ),
        "focus isn't on the timestamp",
      );
      await fullDate.waitFor({ state: "visible" });

      // The next Tab reaches the card's copy button, which copies the date.
      await page.keyboard.press("Tab");
      const copy = page.getByRole("button", { name: `Copy ${FULL_DATE}` });
      assert.isTrue(await copy.evaluate((el) => el === document.activeElement));
      await page.keyboard.press("Enter");
      await page.getByRole("button", { name: "Copied" }).waitFor();
      assert.strictEqual(
        await page.evaluate(() => navigator.clipboard.readText()),
        FULL_DATE,
      );
    } finally {
      await browser.close();
      await server.close();
    }
  }, 60_000);
});
