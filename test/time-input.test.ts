import path from "node:path";

import { assert, describe, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import { chromium } from "playwright";
import { createServer } from "vite";

describe("TimeInput", () => {
  it("takes a typed time, steps with the arrows inside min and max, and clears", async () => {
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

      // A typed time commits on Enter.
      await input.fill("2:30 pm");
      await input.press("Enter");
      assert.strictEqual(await output.textContent(), "time=14:30");
      assert.strictEqual(await input.inputValue(), "2:30 PM");

      // A typed time past max commits nothing and stays, as invalid.
      await input.fill("7:00 pm");
      await input.press("Tab");
      assert.strictEqual(await output.textContent(), "time=14:30");
      assert.strictEqual(await input.inputValue(), "7:00 pm");
      assert.strictEqual(await input.getAttribute("aria-invalid"), "true");

      // The arrows step by the increment and stop at max.
      await input.focus();
      await input.press("ArrowUp");
      assert.strictEqual(await output.textContent(), "time=14:45");
      await input.press("ArrowDown");
      await input.press("ArrowDown");
      assert.strictEqual(await output.textContent(), "time=14:15");
      await input.fill("5:50 pm");
      await input.press("Enter");
      await input.press("ArrowUp");
      assert.strictEqual(await output.textContent(), "time=17:50");

      const clear = page.getByRole("button", { name: "Clear Start time" });
      const hasFocus = () =>
        input.evaluate((element) => element === document.activeElement);
      await clear.click();
      assert.strictEqual(await output.textContent(), "time=none");
      assert.isTrue(await hasFocus());
      await input.fill("9:00");
      await input.press("Enter");
      await clear.press("Enter");
      assert.strictEqual(await output.textContent(), "time=none");
      assert.isTrue(await hasFocus());
      assert.strictEqual(
        await input.getAttribute("placeholder"),
        "e.g., 2:30 PM",
      );
      await input.press("ArrowUp");
      assert.strictEqual(await output.textContent(), "time=12:15");
    } finally {
      await browser.close();
      await server.close();
    }
  }, 60_000);

  it("drops typed text on an arrow step, and keeps it on a refused one", async () => {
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

      await input.fill("2:00 pm");
      await input.press("ArrowUp");
      assert.strictEqual(await output.textContent(), "time=09:15");
      assert.strictEqual(await input.inputValue(), "9:15 AM");

      await input.press("Enter");
      await input.press("Tab");
      assert.strictEqual(await output.textContent(), "time=09:15");
      assert.strictEqual(await input.inputValue(), "9:15 AM");

      await input.fill("2:00 pm");
      await input.press("ArrowUp");
      await input.press("Home");
      await input.press("Delete");
      await page.keyboard.type("10");
      assert.strictEqual(await input.inputValue(), "10:30 AM");
      await input.press("Enter");
      assert.strictEqual(await output.textContent(), "time=10:30");

      await input.press("ArrowUp");
      await input.press("ControlOrMeta+a");
      await page.keyboard.type("4:00 pm");
      assert.strictEqual(await input.inputValue(), "4:00 pm");
      await input.press("Enter");
      assert.strictEqual(await output.textContent(), "time=16:00");

      await input.fill("2:00 pm");
      await input.press("ArrowUp");
      await input.press("ControlOrMeta+a");
      await page.keyboard.type("4:00 pm");
      assert.strictEqual(await input.inputValue(), "4:00 pm");
      await input.press("ArrowUp");
      await input.press("Home");
      await page.keyboard.type("10");
      assert.strictEqual(await input.inputValue(), "104:30 PM");

      await input.fill("4");
      await input.press("ArrowUp");
      await input.press("ControlOrMeta+a");
      await page.keyboard.type("4:00 pm");
      assert.strictEqual(await input.inputValue(), "4:00 pm");
      await input.press("Enter");
      assert.strictEqual(await output.textContent(), "time=16:00");

      await input.fill("6:00 pm");
      await input.press("Enter");
      await input.fill("2:00 pm");
      await input.press("ArrowUp");
      assert.strictEqual(await output.textContent(), "time=18:00");
      assert.strictEqual(await input.inputValue(), "2:00 pm");
      await input.press("Tab");
      assert.strictEqual(await output.textContent(), "time=14:00");

      await input.fill("9:00");
      await input.press("Enter");
      await input.fill("9:15 AM");
      await input.press("ArrowUp");
      await input.press("ControlOrMeta+a");
      await page.keyboard.type("9:15");
      await input.press("Enter");
      assert.strictEqual(await output.textContent(), "time=09:15");
      assert.strictEqual(await input.inputValue(), "9:15 AM");
    } finally {
      await browser.close();
      await server.close();
    }
  }, 60_000);
});
