import path from "node:path";

import { assert, describe, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import { chromium } from "playwright";
import { createServer } from "vite";

describe("Typeahead keyboard", () => {
  it("closes on Escape, and picks the highlighted item with the arrow keys and Enter", async () => {
    const server = await createServer({
      configFile: false,
      root: path.join(import.meta.dirname, "typeahead-client"),
      cacheDir: path.join(
        import.meta.dirname,
        "../node_modules/.vite/typeahead",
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
      const field = page.getByRole("combobox", { name: "City", exact: true });
      const list = page.getByRole("listbox");

      // Escape closes the list the typing opened, and picks nothing.
      await field.click();
      await field.pressSequentially("lo");
      await list.waitFor();
      await page.keyboard.press("Escape");
      await list.waitFor({ state: "hidden" });
      assert.strictEqual(await output.textContent(), "picked=none");

      // "a" leaves Paris and San Francisco; the first is highlighted, so
      // ArrowDown moves to the second and Enter picks it.
      await field.fill("");
      await field.pressSequentially("a");
      await list.waitFor();
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("Enter");
      await page.waitForFunction(
        () => document.querySelector("output")?.textContent === "picked=sfo",
      );
      assert.strictEqual(await field.inputValue(), "San Francisco");
      await list.waitFor({ state: "hidden" });
    } finally {
      await browser.close();
      await server.close();
    }
  }, 60_000);
});
