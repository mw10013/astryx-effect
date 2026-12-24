import path from "node:path";

import { afterAll, assert, beforeAll, describe, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import { type Browser, chromium } from "playwright";
import { createServer, type ViteDevServer } from "vite";

describe("Tooltip Escape", () => {
  let server: ViteDevServer;
  let browser: Browser;

  beforeAll(async () => {
    server = await createServer({
      configFile: false,
      root: path.join(import.meta.dirname, "tooltip-escape-client"),
      cacheDir: path.join(
        import.meta.dirname,
        "../node_modules/.vite/tooltip-escape",
      ),
      server: { port: 0, host: "127.0.0.1" },
      logLevel: "silent",
      plugins: [stylex.vite({ dev: true, classNamePrefix: "app" })],
    });
    await server.listen();
    browser = await chromium.launch();
  }, 60_000);

  afterAll(async () => {
    await browser?.close();
    await server?.close();
  });

  const openPage = async (place: string) => {
    const page = await browser.newPage();
    await page.goto(`${server.resolvedUrls?.local[0] ?? ""}?place=${place}`);
    const trigger = page.getByRole("button", { name: "Jump", exact: true });
    await trigger.waitFor();
    const tooltip = page
      .locator(".astryx-tooltip:visible")
      .filter({ hasText: "Jump" });
    const pressEscape = async () => {
      await page.keyboard.press("Escape");
      await page.waitForTimeout(300);
      return {
        tooltip: await tooltip.isVisible(),
        output: await page.locator("output").textContent(),
      };
    };
    return { page, trigger, tooltip, pressEscape };
  };

  const openTooltip = async (place: string) => {
    const { trigger, tooltip, pressEscape } = await openPage(place);
    await trigger.hover();
    await tooltip.waitFor();
    return { pressEscape };
  };

  it.each(["dialog", "alertdialog"])(
    "closes only the tooltip in a %s, and the next one closes it",
    async (place) => {
      const { pressEscape } = await openTooltip(place);
      assert.deepStrictEqual(await pressEscape(), {
        tooltip: false,
        output: "open=true pane=0",
      });
      assert.deepStrictEqual(await pressEscape(), {
        tooltip: false,
        output: "open=false pane=0",
      });
    },
    60_000,
  );

  it("closes the tooltip when a pane's shortcut cancels the key", async () => {
    const { pressEscape } = await openTooltip("pane");
    assert.deepStrictEqual(await pressEscape(), {
      tooltip: false,
      output: "open=false pane=1",
    });
  }, 60_000);

  it("keeps the tooltip that focus opens as Escape closes a menu", async () => {
    const { page, trigger, pressEscape } = await openPage("menu");
    await trigger.focus();
    await page.keyboard.press("Enter");
    const menu = page.getByRole("menu");
    await menu.waitFor();
    assert.isTrue((await pressEscape()).tooltip);
    assert.isFalse(await menu.isVisible());
    assert.isFalse((await pressEscape()).tooltip);
  }, 60_000);
});
