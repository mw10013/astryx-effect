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
  const trigger = page.getByRole("combobox", { name, exact: true });
  const box = page.locator(".astryx-multi-selector").filter({ has: trigger });
  return {
    trigger,
    badges: box.locator(".astryx-badge"),
    clear: page.getByRole("button", { name: `Clear all ${name}`, exact: true }),
  };
};

const isFocused = (element: Locator) =>
  element.evaluate((node) => node === document.activeElement);

describe("MultiSelector", () => {
  let server: ViteDevServer;
  let browser: Browser;

  beforeAll(async () => {
    server = await createServer({
      configFile: false,
      root: path.join(import.meta.dirname, "multi-selector-client"),
      cacheDir: path.join(
        import.meta.dirname,
        "../node_modules/.vite/multi-selector",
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
    "shows two picks as badges, keeps focus in a form with a name, and clears",
    () =>
      withPage(async (page) => {
        const { trigger, badges, clear } = fieldOf(page, "Tags");
        const list = page.getByRole("listbox");
        const sale = page.getByRole("option", { name: "Sale", exact: true });
        const gift = page.getByRole("option", { name: "Gift idea" });

        await trigger.click();
        await sale.click();
        await outputIs(page, "tags", "tags=sale");
        assert.isTrue(await isFocused(sale));
        await gift.click();
        await outputIs(page, "tags", "tags=sale,gift");
        assert.isTrue(await isFocused(gift));
        assert.deepStrictEqual(await badges.allTextContents(), [
          "Sale",
          "Gift idea",
        ]);

        await page.keyboard.press("Escape");
        await list.waitFor({ state: "hidden" });
        assert.isTrue(await isFocused(trigger));

        await clear.click();
        await outputIs(page, "tags", "tags=");
        assert.strictEqual(await badges.count(), 0);
        assert.strictEqual(await clear.count(), 0);
      }),
    60_000,
  );

  it(
    "with search, filters the list, drops an empty section, passes the text on, and clears",
    () =>
      withPage(async (page) => {
        const { trigger, badges, clear } = fieldOf(page, "Searched tags");
        const search = page.getByRole("combobox", { name: "Search options" });
        const list = page.getByRole("listbox");
        const gift = page.getByRole("option", { name: "Gift idea" });

        await trigger.click();
        await list.getByText("Offers", { exact: true }).waitFor();
        assert.strictEqual(await list.locator(".astryx-divider").count(), 1);

        await search.pressSequentially("gi");
        await outputIs(page, "text", "text=gi");
        await page
          .getByRole("option", { name: "Sale" })
          .waitFor({ state: "detached" });
        assert.strictEqual(await list.textContent(), "OccasionsGift idea");
        assert.strictEqual(await list.locator(".astryx-divider").count(), 0);

        await gift.click();
        await outputIs(page, "tags", "tags=gift");
        await outputIs(page, "text", "text=");
        assert.isTrue(await isFocused(search));
        assert.deepStrictEqual(await badges.allTextContents(), ["Gift idea"]);

        await search.pressSequentially("zz");
        await page
          .getByRole("status")
          .filter({ hasText: "No results found" })
          .waitFor();

        await page.keyboard.press("Escape");
        await list.waitFor({ state: "hidden" });
        await clear.click();
        await outputIs(page, "tags", "tags=");
        assert.strictEqual(await clear.count(), 0);
      }),
    60_000,
  );

  it(
    "while read-only, opens but changes nothing and has no clear button",
    () =>
      withPage(async (page) => {
        await fieldOf(page, "Tags").trigger.click();
        await page.getByRole("option", { name: "Sale", exact: true }).click();
        await outputIs(page, "tags", "tags=sale");
        await page.keyboard.press("Escape");
        await page.getByRole("listbox").waitFor({ state: "hidden" });

        for (const name of ["Read-only tags", "Read-only searched tags"]) {
          const { trigger, clear } = fieldOf(page, name);
          assert.strictEqual(await clear.count(), 0);
          await trigger.click();
          await page.getByRole("option", { name: "Gift idea" }).click();
          await page.keyboard.press("Escape");
          await page.getByRole("listbox").waitFor({ state: "hidden" });
        }
        await outputIs(page, "tags", "tags=sale");
      }),
    60_000,
  );
});
