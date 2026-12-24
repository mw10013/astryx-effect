import path from "node:path";

import { assert, describe, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import { chromium, type Page } from "playwright";
import { createServer } from "vite";

const withPage = async (journey: (page: Page) => Promise<void>) => {
  const server = await createServer({
    configFile: false,
    root: path.join(import.meta.dirname, "tokenizer-client"),
    cacheDir: path.join(import.meta.dirname, "../node_modules/.vite/tokenizer"),
    server: { port: 0, host: "127.0.0.1" },
    logLevel: "silent",
    plugins: [stylex.vite({ dev: true, classNamePrefix: "app" })],
  });
  const browser = await chromium.launch();
  try {
    await server.listen();
    const page = await browser.newPage();
    await page.goto(server.resolvedUrls?.local[0] ?? "");
    await page.locator("output").first().waitFor();
    await journey(page);
  } finally {
    await browser.close();
    await server.close();
  }
};

const outputIs = (page: Page, id: string, text: string) =>
  page.waitForFunction(
    ([selector, expected]) =>
      document.querySelector(selector)?.textContent === expected,
    [`#${id}`, text] as const,
    { timeout: 2000 },
  );

const ownTags = (page: Page) =>
  page.getByRole("combobox", { name: "Own tags", exact: true });

const rowsFor = async (page: Page, query: string) => {
  const input = ownTags(page);
  await input.click();
  await input.fill("");
  await page.getByRole("listbox").waitFor({ state: "hidden" });
  await input.fill(query);
  await page.getByRole("listbox").waitFor();
  return page.getByRole("option").allTextContents();
};

describe("Tokenizer", () => {
  it(
    "adds a token for each match picked, and removes them by Backspace and the remove button",
    () =>
      withPage(async (page) => {
        const input = page.getByRole("combobox", { name: "Tags", exact: true });
        const tokens = page
          .locator(".astryx-tokenizer")
          .first()
          .locator(".astryx-token");

        // Typing filters the list, and the app hears the query.
        await input.click();
        await input.pressSequentially("gi");
        await page
          .getByRole("option", { name: "Gift idea", exact: true })
          .waitFor();
        assert.deepStrictEqual(
          await page.getByRole("option").allTextContents(),
          ["Gift idea"],
        );
        await outputIs(page, "query", "query=gi");

        // Enter adds the highlighted match as a token and clears the query.
        await page.keyboard.press("Enter");
        await outputIs(page, "tags", "tags=gift");
        assert.deepStrictEqual(await tokens.allTextContents(), ["Gift idea"]);
        assert.strictEqual(await input.inputValue(), "");

        // A picked tag leaves the list.
        await input.pressSequentially("s");
        await page.getByRole("option", { name: "Sale", exact: true }).waitFor();
        assert.deepStrictEqual(
          await page.getByRole("option").allTextContents(),
          ["Sale", "Staff pick"],
        );
        await page.keyboard.press("Enter");
        await outputIs(page, "tags", "tags=gift,sale");

        // Escape closes the list and keeps the tokens, closed or open.
        await page.keyboard.press("Escape");
        await page.getByRole("listbox").waitFor({ state: "hidden" });
        await page.keyboard.press("Escape");
        await page.waitForTimeout(300);
        assert.strictEqual(
          await page.locator("#tags").textContent(),
          "tags=gift,sale",
        );

        // Backspace in the empty input removes the last token.
        await page.keyboard.press("Backspace");
        await outputIs(page, "tags", "tags=gift");
        assert.deepStrictEqual(await tokens.allTextContents(), ["Gift idea"]);

        // A token's remove button removes it, and focus stays in the input.
        await page
          .getByRole("button", { name: "Remove Gift idea", exact: true })
          .click();
        await outputIs(page, "tags", "tags=");
        assert.strictEqual(await tokens.count(), 0);
        assert.isTrue(
          await input.evaluate((el) => el === document.activeElement),
        );
      }),
    60_000,
  );

  it(
    "stops adding at maxEntries",
    () =>
      withPage(async (page) => {
        const input = page.getByRole("combobox", {
          name: "Two tags",
          exact: true,
        });
        for (const [query, value] of [
          ["sa", "capped=sale"],
          ["ne", "capped=sale,new"],
        ] as const) {
          await input.click();
          await input.pressSequentially(query);
          await page.getByRole("option").first().waitFor();
          await page.keyboard.press("Enter");
          await outputIs(page, "capped", value);
        }

        // At the limit, typing opens no list and Enter adds nothing.
        await input.pressSequentially("gi");
        await page.keyboard.press("Enter");
        await page.waitForTimeout(300);
        assert.strictEqual(await page.getByRole("option").count(), 0);
        assert.strictEqual(
          await page.locator("#capped").textContent(),
          "capped=sale,new",
        );
      }),
    60_000,
  );

  it(
    "keeps the field when the last row for an item's value is picked and removed",
    () =>
      withPage(async (page) => {
        const input = ownTags(page);
        await input.click();
        await input.pressSequentially("gift");
        await page.getByRole("option").last().click();
        await outputIs(page, "made", "made=gift");
        await page.keyboard.press("Backspace");
        await outputIs(page, "made", "made=");
        assert.strictEqual(await input.count(), 1);
      }),
    60_000,
  );

  it(
    "offers the item whose value is the query, not a create row, whatever its label",
    () =>
      withPage(async (page) => {
        assert.deepStrictEqual(await rowsFor(page, "gift"), ["Gift idea"]);
        assert.deepStrictEqual(await rowsFor(page, "promo"), ["Discounted"]);
      }),
    60_000,
  );

  it(
    "creates and removes a token whose text is an item's value in another letter case",
    () =>
      withPage(async (page) => {
        assert.deepStrictEqual(await rowsFor(page, "GIFT"), [
          "Gift idea",
          'Create "GIFT"',
        ]);
        await page
          .getByRole("option", { name: 'Create "GIFT"', exact: true })
          .click();
        await outputIs(page, "made", "made=GIFT");
        await page.keyboard.press("Backspace");
        await outputIs(page, "made", "made=");
        assert.deepStrictEqual(await rowsFor(page, "gift"), [
          "Gift idea",
          "GIFT",
        ]);
      }),
    60_000,
  );

  it(
    "offers no row for a picked item's value until the item is removed",
    () =>
      withPage(async (page) => {
        await rowsFor(page, "promo");
        await page.getByRole("option").last().click();
        await outputIs(page, "made", "made=promo");
        assert.deepStrictEqual(await rowsFor(page, "promo"), []);
        await ownTags(page).fill("");
        await page.keyboard.press("Backspace");
        await outputIs(page, "made", "made=");
        assert.strictEqual(await ownTags(page).count(), 1);
        assert.deepStrictEqual(await rowsFor(page, "promo"), ["Discounted"]);
      }),
    60_000,
  );
});
