import { assert, describe, it } from "@effect/vitest";
import type { Locator, Page } from "playwright";

import { clientPages } from "./browser.ts";

const newPage = clientPages("tokenizer");

const outputIs = (page: Page, text: string) =>
  page.getByText(text, { exact: true }).waitFor({ timeout: 2000 });

const fieldOf = (page: Page, name: string) => {
  const input = page.getByRole("combobox", { name, exact: true });
  const box = page.locator(".astryx-tokenizer").filter({ has: input });
  return { input, box, tokens: box.locator(".astryx-token") };
};

const isFocused = (input: Locator) =>
  input.evaluate((element) => element === document.activeElement);

describe("Tokenizer", () => {
  const open = async () => {
    const page = await newPage();
    await page.goto("/");
    await page.locator("output").first().waitFor();
    return page;
  };

  it("picks by keyboard and by pointer, removes by Backspace and by a token's button, and clears", async () => {
    const page = await open();
    const { input, box, tokens } = fieldOf(page, "Tags");
    const list = page.getByRole("listbox");

    await input.click();
    await page.keyboard.type("gi");
    await outputIs(page, "text=gi");
    await page.getByRole("option", { name: "Gift idea" }).waitFor();
    await page.keyboard.press("Enter");
    await list.waitFor({ state: "hidden" });
    await outputIs(page, "tags=gift");
    await outputIs(page, "text=");
    assert.isTrue(await isFocused(input));

    await input.click();
    await page.getByRole("option", { name: "Sale" }).click();
    await outputIs(page, "tags=gift,sale");
    assert.deepStrictEqual(await tokens.allTextContents(), [
      "Gift idea",
      "Sale",
    ]);
    assert.isTrue(await isFocused(input));

    await box.getByRole("button", { name: "Remove Gift idea" }).click();
    await outputIs(page, "tags=sale");
    assert.isTrue(await isFocused(input));

    await page.keyboard.press("Backspace");
    await outputIs(page, "tags=");
    assert.strictEqual(await tokens.count(), 0);

    await page.keyboard.type("ne");
    await page.keyboard.press("Enter");
    await outputIs(page, "tags=new");
    await page.keyboard.type("sa");
    await outputIs(page, "text=sa");
    await box.getByRole("button", { name: "Clear all" }).click();
    await outputIs(page, "tags=");
    await outputIs(page, "text=");
    assert.strictEqual(await input.inputValue(), "");
    assert.strictEqual(await tokens.count(), 0);
  }, 60_000);

  it("removes nothing while read-only", async () => {
    const page = await open();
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
  }, 60_000);
});
