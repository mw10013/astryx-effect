import path from "node:path";

import { assert, describe, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import { chromium } from "playwright";
import { createServer } from "vite";

describe("TimeInput", () => {
  it("commits a typed time, reverts unreadable text, shows the app's error, and clears with focus back in the field", async () => {
    const server = await createServer({
      configFile: false,
      root: path.join(import.meta.dirname, "time-input-client"),
      cacheDir: path.join(
        import.meta.dirname,
        "../node_modules/.vite/time-input",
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
      const input = page.getByRole("textbox", { name: "Start time" });
      assert.strictEqual(await output.textContent(), "time=09:00");
      assert.strictEqual(await input.inputValue(), "9:00 AM");

      await input.fill("2:30 pm");
      await input.press("Enter");
      assert.strictEqual(await output.textContent(), "time=14:30");
      assert.strictEqual(await input.inputValue(), "2:30 PM");

      await input.fill("3:15 pm");
      await input.press("Tab");
      assert.strictEqual(await output.textContent(), "time=15:15");

      await input.fill("teatime");
      await input.press("Tab");
      assert.strictEqual(await output.textContent(), "time=15:15");
      assert.strictEqual(await input.inputValue(), "3:15 PM");

      const error = page.getByRole("alert");
      assert.strictEqual(await error.count(), 0);
      await input.fill("7:00 pm");
      await input.press("Enter");
      assert.strictEqual(await output.textContent(), "time=19:00");
      assert.strictEqual(await error.textContent(), "Closed then");
      assert.strictEqual(await input.getAttribute("aria-invalid"), "true");

      const clear = page.getByRole("button", { name: "Clear Start time" });
      await clear.click();
      await page.waitForFunction(
        () => document.activeElement?.tagName === "INPUT",
        undefined,
        { timeout: 2000 },
      );
      assert.strictEqual(await output.textContent(), "time=none");
      assert.strictEqual(await input.inputValue(), "");
      assert.strictEqual(await clear.count(), 0);
    } finally {
      await browser.close();
      await server.close();
    }
  }, 60_000);
});
