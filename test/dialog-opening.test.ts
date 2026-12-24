import path from "node:path";

import { afterAll, assert, beforeAll, describe, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import { type Browser, chromium } from "playwright";
import { createServer, type ViteDevServer } from "vite";

const PAGES = {
  dialog: {
    url: "dialog-client/opening.html",
    trigger: "Rename",
    role: "dialog",
  },
  alertdialog: {
    url: "dialog-client/opening.html?kind=alertdialog",
    trigger: "Rename",
    role: "alertdialog",
  },
  field: {
    url: "dialog-client/opening.html?kind=field",
    trigger: "Rename",
    role: "dialog",
  },
  drawer: {
    url: "drawer-client/index.html",
    trigger: "Show details",
    role: "dialog",
  },
} as const;

describe("Opening a dialog or drawer whose header has Close", () => {
  let server: ViteDevServer;
  let browser: Browser;

  beforeAll(async () => {
    server = await createServer({
      configFile: false,
      root: import.meta.dirname,
      cacheDir: path.join(
        import.meta.dirname,
        "../node_modules/.vite/dialog-opening",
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

  const openByEnter = async (kind: keyof typeof PAGES) => {
    const { url, trigger, role } = PAGES[kind];
    const page = await browser.newPage();
    await page.goto(`${server.resolvedUrls?.local[0] ?? ""}${url}`);
    await page.getByRole("button", { name: trigger, exact: true }).focus();
    await page.keyboard.press("Enter");
    const dialog = page.getByRole(role);
    await dialog.waitFor();
    await page.waitForTimeout(800);
    const tooltip = page
      .locator(".astryx-tooltip:visible")
      .filter({ hasText: "Close" });
    const pressEscape = async () => {
      await page.keyboard.press("Escape");
      await page.waitForTimeout(500);
      return {
        tooltip: await tooltip.isVisible(),
        dialog: await dialog.isVisible(),
      };
    };
    const close = dialog.getByRole("button", { name: "Close", exact: true });
    return { page, dialog, tooltip, close, pressEscape };
  };

  const kinds = ["dialog", "alertdialog", "drawer"] as const;

  it.each(kinds)(
    "shows no tooltip in a %s opened by Enter, so one Escape closes it",
    async (kind) => {
      const { tooltip, pressEscape } = await openByEnter(kind);
      const opened = await tooltip.isVisible();
      assert.deepStrictEqual(
        { opened, escaped: await pressEscape() },
        { opened: false, escaped: { tooltip: false, dialog: false } },
      );
    },
    60_000,
  );

  it.each(
    kinds.flatMap((kind) => [[kind, "Tab"] as const, [kind, "hover"] as const]),
  )(
    "gives the first Escape in a %s to Close's tooltip from %s",
    async (kind, how) => {
      const { page, close, tooltip, pressEscape } = await openByEnter(kind);
      if (how === "hover") await close.hover();
      else {
        await page.keyboard.press("Tab");
        if (!(await close.evaluate((el) => el === document.activeElement)))
          await page.keyboard.press("Shift+Tab");
      }
      await tooltip.waitFor({ timeout: 5000 });
      assert.deepStrictEqual(
        [await pressEscape(), await pressEscape()],
        [
          { tooltip: false, dialog: true },
          { tooltip: false, dialog: false },
        ],
      );
    },
    60_000,
  );

  it.each([
    ["dialog", "dialog", "Rename folder"],
    ["alertdialog", "alertdialog", "Rename folder"],
    ["drawer", "dialog", "Details"],
    ["field", "textbox", "Name"],
  ] as const)(
    "focuses in a %s the %s named %s, and no ring on a popup",
    async (kind, role, name) => {
      const { page } = await openByEnter(kind);
      const target = page.getByRole(role, { name, exact: true });
      const { focused, outline } = await target.evaluate((el) => ({
        focused: el === document.activeElement,
        outline: getComputedStyle(el).outlineStyle,
      }));
      assert.isTrue(focused);
      if (kind !== "field") assert.strictEqual(outline, "none");
    },
    60_000,
  );
});
