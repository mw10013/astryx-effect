import path from "node:path";

import { assert, describe, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import { chromium } from "playwright";
import { createServer } from "vite";

describe("InfoTip", () => {
  it("previews on hover and focus, pins on a press, and closes on Escape", async () => {
    const server = await createServer({
      configFile: false,
      root: path.join(import.meta.dirname, "info-tip-client"),
      cacheDir: path.join(
        import.meta.dirname,
        "../node_modules/.vite/info-tip",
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
      const button = page.getByRole("button", { name: "More information" });
      await button.waitFor();
      const help = page.getByRole("tooltip", {
        name: "30-day rolling average.",
        includeHidden: true,
      });

      // The help is the button's description, hidden until asked for.
      assert.strictEqual(
        await button.getAttribute("aria-describedby"),
        await help.getAttribute("id"),
      );
      assert.isFalse(await help.isVisible());
      assert.strictEqual(await button.getAttribute("aria-expanded"), "false");

      // Hover previews it, and the pointer leaving closes the preview.
      await button.hover();
      await help.waitFor({ state: "visible" });
      assert.strictEqual(await button.getAttribute("aria-expanded"), "false");
      await page.getByText("Elsewhere").hover();
      await help.waitFor({ state: "hidden" });

      // A press pins it: it outlasts the pointer until Escape.
      await button.click();
      await help.waitFor({ state: "visible" });
      assert.strictEqual(await button.getAttribute("aria-expanded"), "true");
      await page.getByText("Elsewhere").hover();
      await page.waitForTimeout(300);
      assert.isTrue(await help.isVisible(), "the pin ended with the pointer");
      await page.keyboard.press("Escape");
      await help.waitFor({ state: "hidden" });
      assert.strictEqual(await button.getAttribute("aria-expanded"), "false");

      // A second press closes a pinned tip.
      await button.click();
      await help.waitFor({ state: "visible" });
      await button.click();
      await help.waitFor({ state: "hidden" });
      assert.strictEqual(await button.getAttribute("aria-expanded"), "false");

      // Keyboard focus previews it, Enter pins it, and a press outside
      // closes it.
      await page.getByText("Retention").click();
      await page.keyboard.press("Tab");
      await help.waitFor({ state: "visible" });
      assert.strictEqual(await button.getAttribute("aria-expanded"), "false");
      await page.keyboard.press("Enter");
      assert.strictEqual(await button.getAttribute("aria-expanded"), "true");
      await page.getByText("Elsewhere").click();
      await help.waitFor({ state: "hidden" });
      assert.strictEqual(await button.getAttribute("aria-expanded"), "false");
    } finally {
      await browser.close();
      await server.close();
    }
  }, 60_000);
});
