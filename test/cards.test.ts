import path from "node:path";

import { assert, describe, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import { chromium } from "playwright";
import { createServer } from "vite";

describe("ClickableCard and SelectableCard", () => {
  it("act on a click on the surface, and leave a nested control's click to it", async () => {
    const server = await createServer({
      configFile: false,
      root: path.join(import.meta.dirname, "card-client"),
      cacheDir: path.join(import.meta.dirname, "../node_modules/.vite/cards"),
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

      await page.getByTestId("card-body").click();
      await page.getByRole("button", { name: "Share" }).click();
      await page.getByTestId("disabled-body").click();
      await page.getByTestId("plan-body").click();
      await page.getByTestId("terms-body").click();
      await page.getByTestId("link-body").click();
      // The card clicks its link once its mount hears the surface's click.
      await page.waitForURL(/#settings$/u);

      assert.strictEqual(
        await output.textContent(),
        "card=1 share=1 plan=true terms=true",
      );
      assert.strictEqual(
        await page
          .getByRole("checkbox", { name: "Pro plan" })
          .getAttribute("aria-checked"),
        "true",
      );
      // A disabled card keeps its tab stop.
      await page.getByRole("button", { name: "Disabled report" }).focus();
      assert.isTrue(
        await page
          .getByRole("button", { name: "Disabled report" })
          .evaluate((element) => element === document.activeElement),
      );
    } finally {
      await browser.close();
      await server.close();
    }
  }, 60_000);
});
