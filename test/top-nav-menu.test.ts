import path from "node:path";

import { assert, describe, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import { chromium, type Page } from "playwright";
import { createServer } from "vite";

const withPage = async (check: (page: Page) => Promise<void>) => {
  const server = await createServer({
    configFile: false,
    root: path.join(import.meta.dirname, "top-nav-menu-client"),
    cacheDir: path.join(
      import.meta.dirname,
      "../node_modules/.vite/top-nav-menu",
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
    await check(page);
  } finally {
    await browser.close();
    await server.close();
  }
};

describe("TopNavMenu", () => {
  it(
    "opens by key and by hover, moves by arrow, picks, and takes no clicks once closed",
    () =>
      withPage(async (page) => {
        const trigger = page.getByRole("button", { name: "Products" });
        const menu = page.getByRole("menu", { name: "Products" });
        const output = page.locator("output");
        await trigger.waitFor();
        const focused = (name: string) =>
          page
            .getByRole("menuitem", { name })
            .evaluate((element) => element === document.activeElement);

        // Enter opens the menu on its first row; ArrowDown moves; Escape
        // closes it and gives focus back to the trigger.
        await trigger.focus();
        await page.keyboard.press("Enter");
        await menu.waitFor();
        assert.strictEqual(await trigger.getAttribute("aria-expanded"), "true");
        await page.waitForFunction(
          () => document.activeElement?.textContent === "Analytics",
        );
        await page.keyboard.press("ArrowDown");
        assert.isTrue(await focused("Messaging"));
        await page.keyboard.press("Escape");
        await menu.waitFor({ state: "hidden" });
        assert.isTrue(
          await trigger.evaluate(
            (element) => element === document.activeElement,
          ),
        );

        // The closed menu takes no clicks: the button under it gets them.
        await page.getByRole("button", { name: "Under" }).click({
          position: { x: 40, y: 20 },
        });
        await page.waitForFunction(() =>
          document.querySelector("output")?.textContent?.endsWith("under=1"),
        );

        // Resting the pointer on the trigger opens it; picking a row without
        // a link emits `Picked` with its title and closes the menu.
        await trigger.hover();
        await menu.waitFor();
        await page.getByRole("menuitem", { name: "Security" }).click();
        await menu.waitFor({ state: "hidden" });
        assert.strictEqual(
          await output.textContent(),
          "picked=Security under=1",
        );

        // Typing a row's first letter moves to it.
        await trigger.focus();
        await page.keyboard.press("Enter");
        await menu.waitFor();
        await page.keyboard.press("m");
        assert.isTrue(await focused("Messaging"));
      }),
    60_000,
  );

  it(
    "leaves the highlight to the keyboard while the pointer rests on a row",
    () =>
      withPage(async (page) => {
        const trigger = page.getByRole("button", { name: "Products" });
        const menu = page.getByRole("menu", { name: "Products" });
        const focusedRow = () =>
          page.evaluate(() => document.activeElement?.textContent);

        await trigger.click();
        await page.getByRole("menuitem", { name: "Security" }).click();
        await menu.waitFor({ state: "hidden" });

        await page.keyboard.press("Enter");
        await page.waitForFunction(
          () => document.activeElement?.getAttribute("role") === "menuitem",
        );
        await page.waitForFunction(() =>
          document
            .querySelector("[role=menuitem]:hover")
            ?.textContent.startsWith("Security"),
        );
        await page.waitForFunction(() => document.getAnimations().length === 0);
        assert.strictEqual(await focusedRow(), "Analytics");
        await page.keyboard.press("ArrowDown");
        assert.strictEqual(await focusedRow(), "Messaging");
        await page.keyboard.press("Enter");
        await menu.waitFor({ state: "hidden" });
        assert.strictEqual(
          await page.locator("output").textContent(),
          "picked=Messaging under=0",
        );
      }),
    60_000,
  );
});
