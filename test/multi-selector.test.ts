import { assert, describe, it } from "@effect/vitest";
import type { Locator, Page } from "playwright";

import { clientPages } from "./browser.ts";

const newPage = clientPages("multi-selector");

const outputIs = (page: Page, text: string) =>
  page.getByText(text, { exact: true }).waitFor({ timeout: 2000 });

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
  const open = async () => {
    const page = await newPage();
    await page.goto("/");
    await page.locator("output").first().waitFor();
    return page;
  };

  it("shows two picks as badges, keeps focus in a form with a name, and clears", async () => {
    const page = await open();
    const { trigger, badges, clear } = fieldOf(page, "Tags");
    const list = page.getByRole("listbox");
    const sale = page.getByRole("option", { name: "Sale", exact: true });
    const gift = page.getByRole("option", { name: "Gift idea" });

    await trigger.click();
    await sale.click();
    await outputIs(page, "tags=sale");
    assert.isTrue(await isFocused(sale));
    await gift.click();
    await outputIs(page, "tags=sale,gift");
    assert.isTrue(await isFocused(gift));
    assert.deepStrictEqual(await badges.allTextContents(), [
      "Sale",
      "Gift idea",
    ]);

    await page.keyboard.press("Escape");
    await list.waitFor({ state: "hidden" });
    assert.isTrue(await isFocused(trigger));

    await clear.click();
    await outputIs(page, "tags=");
    assert.strictEqual(await badges.count(), 0);
    assert.strictEqual(await clear.count(), 0);
  }, 60_000);

  it("with search, filters the list, drops an empty section, passes the text on, and clears", async () => {
    const page = await open();
    const { trigger, badges, clear } = fieldOf(page, "Searched tags");
    const search = page.getByRole("combobox", { name: "Search options" });
    const list = page.getByRole("listbox");
    const gift = page.getByRole("option", { name: "Gift idea" });

    await trigger.click();
    await list.getByText("Offers", { exact: true }).waitFor();
    assert.strictEqual(await list.locator(".astryx-divider").count(), 1);

    await search.pressSequentially("gi");
    await outputIs(page, "text=gi");
    await page
      .getByRole("option", { name: "Sale" })
      .waitFor({ state: "detached" });
    assert.strictEqual(await list.textContent(), "OccasionsGift idea");
    assert.strictEqual(await list.locator(".astryx-divider").count(), 0);

    await gift.click();
    await outputIs(page, "tags=gift");
    await outputIs(page, "text=");
    assert.isTrue(await isFocused(search));
    assert.deepStrictEqual(await badges.allTextContents(), ["Gift idea"]);

    await search.pressSequentially("gi");
    await clear.click();
    await outputIs(page, "tags=");
    await outputIs(page, "text=");
    assert.isTrue(await list.isVisible());
    assert.isTrue(await isFocused(search));
    await gift.click();
    await outputIs(page, "tags=gift");

    await search.pressSequentially("zz");
    await page
      .getByRole("status")
      .filter({ hasText: "No results found" })
      .waitFor();

    await page.keyboard.press("Escape");
    await list.waitFor({ state: "hidden" });
    await clear.click();
    await outputIs(page, "tags=");
    assert.strictEqual(await clear.count(), 0);
  }, 60_000);

  it("rings a ghost selector for the keyboard, not for a mouse click that opens its search", async () => {
    const page = await open();
    const { trigger } = fieldOf(page, "Ghost tags");
    const outline = () =>
      page
        .locator(".astryx-multi-selector")
        .filter({ has: trigger })
        .evaluate((node) => getComputedStyle(node).outlineStyle);

    await trigger.click();
    const search = page.getByRole("combobox", { name: "Search options" });
    await search.and(page.locator(":focus")).waitFor();
    assert.strictEqual(await outline(), "none");

    await page.keyboard.press("Escape");
    await trigger.and(page.locator(":focus")).waitFor();
    assert.strictEqual(await outline(), "solid");
  }, 60_000);

  it("draws no clear button while read-only", async () => {
    const page = await open();
    await fieldOf(page, "Tags").trigger.click();
    await page.getByRole("option", { name: "Sale", exact: true }).click();
    await outputIs(page, "tags=sale");
    await page.keyboard.press("Escape");
    await fieldOf(page, "Tags").clear.waitFor();
    for (const name of ["Read-only tags", "Read-only searched tags"])
      assert.strictEqual(await fieldOf(page, name).clear.count(), 0);
  }, 60_000);
});
