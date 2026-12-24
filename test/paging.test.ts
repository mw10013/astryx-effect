import path from "node:path";

import { assert, describe, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import { chromium, type Locator, type Page } from "playwright";
import { createServer } from "vite";

const onPage = async (run: (page: Page) => Promise<void>) => {
  const server = await createServer({
    configFile: false,
    root: path.join(import.meta.dirname, "paging-client"),
    cacheDir: path.join(import.meta.dirname, "../node_modules/.vite/paging"),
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

const isFocused = (element: Locator) =>
  element.evaluate((el) => el === document.activeElement);

describe("Pagination and Lightbox", () => {
  it(
    "keep focus on Next at the last page and the last photo",
    () =>
      onPage(async (page) => {
        const nextPage = page.getByRole("button", { name: "Go to next page" });
        await nextPage.focus();
        await page.keyboard.press("Enter");
        await page.locator("[aria-current=page]", { hasText: "3" }).waitFor();
        assert.isTrue(await isFocused(nextPage));

        await page.getByRole("button", { name: "Show photos" }).click();
        const at = (alt: string) => page.getByRole("dialog", { name: alt });
        await at("A lake").waitFor();
        const close = page.getByRole("button", { name: "Close" });
        await close.focus();
        await page.keyboard.press("ArrowRight");
        await at("A hill").waitFor();
        assert.isTrue(await isFocused(close));

        const next = page.getByRole("button", { name: "Next", exact: true });
        await next.focus();
        await page.keyboard.press("Enter");
        await at("A dune").waitFor();
        assert.isTrue(await isFocused(next));
        await page.keyboard.press("ArrowLeft");
        await at("A hill").waitFor();

        await close.press("Enter");
        await page.getByRole("dialog").waitFor({ state: "detached" });
      }),
    60_000,
  );
});
