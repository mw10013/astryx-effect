import path from "node:path";

import { assert, describe, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import { chromium, type Page } from "playwright";
import { createServer } from "vite";

const onPage = async (run: (page: Page) => Promise<void>) => {
  const server = await createServer({
    configFile: false,
    root: path.join(import.meta.dirname, "popover-client"),
    cacheDir: path.join(import.meta.dirname, "../node_modules/.vite/popover"),
    server: { port: 0, host: "127.0.0.1" },
    logLevel: "silent",
    plugins: [stylex.vite({ dev: true, classNamePrefix: "app" })],
  });
  const browser = await chromium.launch();
  try {
    await server.listen();
    const page = await browser.newPage();
    page.setDefaultTimeout(10_000);
    await page.goto(server.resolvedUrls?.local[0] ?? "");
    await run(page);
  } finally {
    await browser.close();
    await server.close();
  }
};

const gapOf = (page: Page, trigger: string) =>
  page.getByRole("dialog").evaluate((popup, name) => {
    const button = [...document.querySelectorAll("button")].find(
      (one) => one.textContent === name,
    );
    const a = button?.getBoundingClientRect() ?? new DOMRect();
    const b = popup.getBoundingClientRect();
    return Math.max(
      a.top - b.bottom,
      b.top - a.bottom,
      a.left - b.right,
      b.left - a.right,
    );
  }, trigger);

describe("Popover", () => {
  it(
    "is named by its label or its title, 4px from the trigger on each side",
    () =>
      onPage(async (page) => {
        for (const side of ["top", "bottom", "left", "right"]) {
          for (const [kind, name] of [
            ["Plain", "Hint"],
            ["Titled", "Share folder"],
          ] as const) {
            const trigger = `${kind} ${side}`;
            await page
              .getByRole("button", { name: trigger, exact: true })
              .click();
            const popup = page.getByRole("dialog", { name, exact: true });
            await popup.waitFor();
            await popup.evaluate((el) =>
              Promise.all(el.getAnimations().map(({ finished }) => finished)),
            );
            assert.approximately(await gapOf(page, trigger), 4, 0.5, trigger);
            await page.keyboard.press("Escape");
            await popup.waitFor({ state: "detached" });
          }
        }
      }),
    60_000,
  );

  it(
    "draws the kit's initialFocus and close parts in a content function",
    () =>
      onPage(async (page) => {
        await page.getByRole("button", { name: "Titled bottom" }).click();
        const popup = page.getByRole("dialog", { name: "Share folder" });
        await page.waitForFunction(
          () => document.activeElement?.ariaLabel === "Email",
        );
        await popup.getByRole("button", { name: "Close" }).click();
        await popup.waitFor({ state: "detached" });
      }),
    60_000,
  );
});
