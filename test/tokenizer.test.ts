import path from "node:path";

import { afterAll, assert, beforeAll, describe, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import { type Browser, chromium, type Locator, type Page } from "playwright";
import { createServer, type ViteDevServer } from "vite";

const outputIs = (page: Page, id: string, text: string) =>
  page.waitForFunction(
    ([selector, expected]) =>
      document.querySelector(selector)?.textContent === expected,
    [`#${id}`, text] as const,
    { timeout: 2000 },
  );

const fieldOf = (page: Page, name: string) => {
  const input = page.getByRole("combobox", { name, exact: true });
  const box = page.locator(".astryx-tokenizer").filter({ has: input });
  return { input, box, tokens: box.locator(".astryx-token") };
};

const isFocused = (input: Locator) =>
  input.evaluate((element) => element === document.activeElement);

describe("Tokenizer", () => {
  let server: ViteDevServer;
  let browser: Browser;

  beforeAll(async () => {
    server = await createServer({
      configFile: false,
      root: path.join(import.meta.dirname, "tokenizer-client"),
      cacheDir: path.join(
        import.meta.dirname,
        "../node_modules/.vite/tokenizer",
      ),
      server: { port: 0, host: "127.0.0.1" },
      logLevel: "silent",
      plugins: [stylex.vite({ dev: true, classNamePrefix: "app" })],
    });
    await server.listen();
    browser = await chromium.launch();
  }, 60_000);

  afterAll(async () => {
    await browser.close();
    await server.close();
  });

  const withPage = async (journey: (page: Page) => Promise<void>) => {
    const page = await browser.newPage();
    try {
      await page.goto(server.resolvedUrls?.local[0] ?? "");
      await page.locator("output").first().waitFor();
      await journey(page);
    } finally {
      await page.close();
    }
  };

  it(
    "picks by keyboard and by pointer, removes by Backspace and by a token's button, and clears",
    () =>
      withPage(async (page) => {
        const { input, box, tokens } = fieldOf(page, "Tags");
        const list = page.getByRole("listbox");

        await input.click();
        await page.keyboard.type("gi");
        await outputIs(page, "text", "text=gi");
        await page.getByRole("option", { name: "Gift idea" }).waitFor();
        await page.keyboard.press("Enter");
        await list.waitFor({ state: "hidden" });
        await outputIs(page, "tags", "tags=gift");
        await outputIs(page, "text", "text=");
        assert.isTrue(await isFocused(input));

        await input.click();
        await page.getByRole("option", { name: "Sale" }).click();
        await outputIs(page, "tags", "tags=gift,sale");
        assert.deepStrictEqual(await tokens.allTextContents(), [
          "Gift idea",
          "Sale",
        ]);
        assert.isTrue(await isFocused(input));

        await box.getByRole("button", { name: "Remove Gift idea" }).click();
        await outputIs(page, "tags", "tags=sale");
        assert.isTrue(await isFocused(input));

        await page.keyboard.press("Backspace");
        await outputIs(page, "tags", "tags=");
        assert.strictEqual(await tokens.count(), 0);

        await page.keyboard.type("ne");
        await page.keyboard.press("Enter");
        await outputIs(page, "tags", "tags=new");
        await page.keyboard.type("sa");
        await outputIs(page, "text", "text=sa");
        await box.getByRole("button", { name: "Clear all" }).click();
        await outputIs(page, "tags", "tags=");
        await outputIs(page, "text", "text=");
        assert.strictEqual(await input.inputValue(), "");
        assert.strictEqual(await tokens.count(), 0);
      }),
    60_000,
  );

  it(
    "removes nothing while read-only",
    () =>
      withPage(async (page) => {
        const { input, box, tokens } = fieldOf(page, "Read-only tags");
        assert.strictEqual(await box.getByRole("button").count(), 0);
        await input.click();
        await page.getByRole("option", { name: "Sale" }).click();
        await page.keyboard.press("Backspace");
        await page.keyboard.press("Escape");
        await page.getByRole("listbox").waitFor({ state: "hidden" });
        await page.keyboard.press("Escape");
        await page.waitForTimeout(300);
        assert.strictEqual(await tokens.count(), 2);
      }),
    60_000,
  );
});
