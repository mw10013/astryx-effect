import path from "node:path";

import { assert, describe, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import { chromium } from "playwright";
import { createServer } from "vite";

describe("Dialog purpose", () => {
  it("closes on a press outside for info, and only on Escape for form", async () => {
    const server = await createServer({
      configFile: false,
      root: path.join(import.meta.dirname, "dialog-client"),
      cacheDir: path.join(import.meta.dirname, "../node_modules/.vite/dialog"),
      server: { port: 0, host: "127.0.0.1" },
      logLevel: "silent",
      plugins: [stylex.vite({ dev: true, classNamePrefix: "app" })],
    });
    const browser = await chromium.launch();
    try {
      await server.listen();
      const page = await browser.newPage();
      const output = page.locator("output");
      const open = async (purpose: string) => {
        await page.goto(
          `${server.resolvedUrls?.local[0] ?? ""}?purpose=${purpose}`,
        );
        await page.getByRole("dialog", { name: "Rename" }).waitFor();
      };
      // A press on the backdrop, far from the centered popup.
      const pressOutside = () => page.mouse.click(5, 5);

      await open("info");
      await pressOutside();
      await page.waitForFunction(
        () => document.querySelector("output")?.textContent === "open=false",
      );

      await open("form");
      await pressOutside();
      // Give a close request time to arrive before reading the state.
      await page.waitForTimeout(300);
      assert.strictEqual(await output.textContent(), "open=true");
      await page.keyboard.press("Escape");
      await page.waitForFunction(
        () => document.querySelector("output")?.textContent === "open=false",
      );
    } finally {
      await browser.close();
      await server.close();
    }
  }, 60_000);
});
