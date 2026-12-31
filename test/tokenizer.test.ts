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
    page.setDefaultTimeout(5000);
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

  for (const [name, movesWhatIsBelow] of [
    ["unfocusedInline", true],
    ["unfocusedLayer", false],
  ] as const) {
    it(`with ${name}, folds the tokens past one row until focus comes, and a press that brings it lands on its button`, async () => {
      const page = await open();
      const { input, box, tokens } = fieldOf(page, name);
      const more = box.getByText("+3 more");
      const top = () =>
        page
          .locator(`#below-${name}`)
          .evaluate((element) => element.getBoundingClientRect().top);
      const height = async () => (await box.boundingBox())?.height ?? 0;
      const last = tokens.filter({ hasText: "Dublin" });
      await more.waitFor();
      assert.isFalse(await last.isVisible());
      const [foldedTop, foldedHeight] = [await top(), await height()];
      assert.strictEqual(foldedHeight, 32);

      await input.focus();
      await last.waitFor();
      assert.isTrue(await isFocused(input));
      assert.isFalse(await more.isVisible());
      assert.isAbove(await height(), foldedHeight);
      assert.strictEqual((await top()) > foldedTop, movesWhatIsBelow);
      // The ancestor's `overflow: hidden` must not clip it.
      const isOnTop = await last.evaluate((token) => {
        const { left, top: y, height: h } = token.getBoundingClientRect();
        return token.contains(document.elementFromPoint(left + 8, y + h / 2));
      });
      assert.isTrue(isOnTop);

      await page.keyboard.type("dub");
      await page.getByRole("option", { name: "Dublin" }).waitFor();
      await page.keyboard.press("Escape");
      await page.getByRole("listbox").waitFor({ state: "hidden" });
      await input.blur();
      await more.waitFor();
      assert.strictEqual(await height(), foldedHeight);
      assert.strictEqual(await top(), foldedTop);

      await input.focus();
      await page.keyboard.press("ArrowLeft");
      const focused = page.locator(":focus");
      await focused.filter({ hasText: "Dublin" }).waitFor();
      await focused.evaluate((chip: HTMLElement) => {
        chip.blur();
        chip.focus();
      });
      await page.evaluate(
        () =>
          new Promise((resolve) => {
            requestAnimationFrame(() => requestAnimationFrame(resolve));
          }),
      );
      assert.isTrue(await last.isVisible());
      await focused.blur();
      await more.waitFor();
      assert.deepStrictEqual(
        await tokens.filter({ visible: true }).allTextContents(),
        ["Amsterdam"],
      );

      await box.getByRole("button", { name: "Remove Amsterdam" }).click();
      await tokens.filter({ hasText: "Amsterdam" }).waitFor({
        state: "detached",
      });
      assert.strictEqual(await tokens.count(), 3);
    }, 60_000);
  }
});
