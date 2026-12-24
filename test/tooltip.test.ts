import path from "node:path";

import { assert, describe, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import { chromium } from "playwright";
import { createServer } from "vite";

describe("Tooltip", () => {
  it("shows its text on hover, describes its trigger while closed, and closes before its dialog", async () => {
    const server = await createServer({
      configFile: false,
      root: path.join(import.meta.dirname, "tooltip-client"),
      cacheDir: path.join(import.meta.dirname, "../node_modules/.vite/tooltip"),
      server: { port: 0, host: "127.0.0.1" },
      logLevel: "silent",
      plugins: [stylex.vite({ dev: true, classNamePrefix: "app" })],
    });
    const browser = await chromium.launch();
    try {
      await server.listen();
      const page = await browser.newPage();
      await page.goto(server.resolvedUrls?.local[0] ?? "");
      const dialog = page.getByRole("dialog", { name: "Folders" });
      const button = page.getByRole("button", { name: "Jump" });
      const tooltip = page.getByRole("tooltip", { name: "Jump to a folder" });
      await dialog.waitFor();

      const description = page.locator(
        `[id="${(await button.getAttribute("aria-describedby")) ?? ""}"]`,
      );
      assert.strictEqual(await description.textContent(), "Jump to a folder");
      assert.isFalse(await tooltip.isVisible());

      await button.hover();
      await tooltip.waitFor();

      await page.keyboard.press("Escape");
      await tooltip.waitFor({ state: "hidden" });
      await page.waitForTimeout(300);
      assert.isTrue(await dialog.isVisible(), "Escape closed the dialog too");
      await page.keyboard.press("Escape");
      await dialog.waitFor({ state: "hidden" });
    } finally {
      await browser.close();
      await server.close();
    }
  }, 60_000);
});
