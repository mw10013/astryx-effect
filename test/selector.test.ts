import path from "node:path";

import { assert, describe, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import { chromium, type Page } from "playwright";
import { createServer } from "vite";

const withPage = async (journey: (page: Page) => Promise<void>) => {
  const server = await createServer({
    configFile: false,
    root: path.join(import.meta.dirname, "selector-client"),
    cacheDir: path.join(import.meta.dirname, "../node_modules/.vite/selector"),
    server: { port: 0, host: "127.0.0.1" },
    logLevel: "silent",
    plugins: [stylex.vite({ dev: true, classNamePrefix: "app" })],
  });
  const browser = await chromium.launch();
  try {
    await server.listen();
    const page = await browser.newPage();
    page.setDefaultTimeout(5000);
    await page.goto(server.resolvedUrls?.local[0] ?? "");
    await page.getByRole("dialog").waitFor();
    await journey(page);
  } finally {
    await browser.close();
    await server.close();
  }
};

const outputIs = (page: Page, text: string) =>
  page.waitForFunction(
    (expected) => document.querySelector("output")?.textContent === expected,
    text,
    { timeout: 2000 },
  );

describe("Selector in a dialog", () => {
  it(
    "a read-only one opens no list by press or key, and the first Escape is the dialog's",
    () =>
      withPage(async (page) => {
        const field = page.getByRole("combobox", {
          name: "Fixed plan",
          exact: true,
        });
        const open = {
          press: () => field.click(),
          Enter: () => field.press("Enter"),
          Space: () => field.press("Space"),
          ArrowDown: () => field.press("ArrowDown"),
          ArrowUp: () => field.press("ArrowUp"),
        };
        for (const [index, [how, act]] of Object.entries(open).entries()) {
          await act();
          await page.waitForTimeout(100);
          assert.strictEqual(await page.getByRole("option").count(), 0, how);
          await page.keyboard.press("Escape");
          await outputIs(page, `plan=team, closes=${String(index + 1)}`);
        }
      }),
    60_000,
  );

  it(
    "one Escape or press outside closes the list, and the next the dialog",
    () =>
      withPage(async (page) => {
        const field = page.getByRole("combobox", { name: "Plan", exact: true });
        const list = page.getByRole("listbox");
        const leave = {
          Escape: () => page.keyboard.press("Escape"),
          press: () => page.mouse.click(5, 5),
        };
        for (const [index, [how, act]] of Object.entries(leave).entries()) {
          await field.click();
          await list.waitFor();
          await page.waitForTimeout(500);
          await act();
          await list.waitFor({ state: "hidden" });
          assert.strictEqual(
            await page.locator("output").textContent(),
            `plan=team, closes=${String(index)}`,
            how,
          );
          await act();
          await outputIs(page, `plan=team, closes=${String(index + 1)}`);
        }
      }),
    60_000,
  );
});
