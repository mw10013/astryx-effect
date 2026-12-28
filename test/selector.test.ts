import { assert, describe, it } from "@effect/vitest";
import type { BrowserContextOptions, Locator, Page } from "playwright";

import { clientPages } from "./browser.ts";

const newPage = clientPages("selector");

const outputIs = (page: Page, text: string) =>
  page.getByText(text, { exact: true }).waitFor({ timeout: 2000 });

const triggerOf = (page: Page, name: string) =>
  page.getByRole("combobox", { name, exact: true });

const optionOf = (page: Page, name: string | RegExp) =>
  page.getByRole("option", { name });

const focused = (page: Page, element: Locator) =>
  element.and(page.locator(":focus")).waitFor({ timeout: 2000 });

describe("Selector", () => {
  const open = async (options?: BrowserContextOptions) => {
    const page = await newPage(options);
    await page.goto("/");
    await page.locator("output").first().waitFor();
    return page;
  };

  it("lists sections, keeps a disabled option, and shows the pick's icon and label", async () => {
    const page = await open();
    const trigger = triggerOf(page, "Food");
    assert.strictEqual(await trigger.textContent(), "Select…");

    await trigger.click();
    const list = page.getByRole("listbox", { name: "Food" });
    assert.strictEqual(
      await list
        .getByRole("group", { name: "Fruit" })
        .getByRole("option")
        .count(),
      2,
    );
    assert.strictEqual(await list.locator(".astryx-divider").count(), 1);
    assert.strictEqual(
      await optionOf(page, "Beet").getAttribute("aria-disabled"),
      "true",
    );
    await optionOf(page, "Beet").click({ force: true });
    await outputIs(page, "food=");

    await optionOf(page, /^Apple/u).click();
    await outputIs(page, "food=apple");
    await list.waitFor({ state: "hidden" });
    await focused(page, trigger);
    assert.strictEqual(await trigger.textContent(), "Apple");
    assert.strictEqual(await trigger.locator("svg").count(), 2);
  }, 60_000);

  it("picks and clears with the keyboard, and clears with its button", async () => {
    const page = await open();
    const trigger = triggerOf(page, "Food");
    await trigger.press("Enter");
    await focused(page, optionOf(page, /^Apple/u));
    await page.keyboard.press("ArrowDown");
    await focused(page, optionOf(page, "Pear"));
    await page.keyboard.press("Enter");
    await outputIs(page, "food=pear");
    await focused(page, trigger);

    await page.keyboard.press("Delete");
    await outputIs(page, "food=");

    await trigger.press("Enter");
    await optionOf(page, "Kelp").click();
    await outputIs(page, "food=Kelp");
    const clear = page.getByRole("button", { name: "Clear Food", exact: true });
    await clear.click();
    await outputIs(page, "food=");
    await focused(page, trigger);
    assert.strictEqual(await clear.count(), 0);
  }, 60_000);

  it("with search, filters, says what it found, clears the text and picks", async () => {
    const page = await open();
    const trigger = triggerOf(page, "Searched food");
    const search = triggerOf(page, "Search options");
    const status = page.getByRole("status");

    await trigger.click();
    await page.getByRole("dialog", { name: "Searched food" }).waitFor();
    await focused(page, search);

    await search.pressSequentially("ar");
    await outputIs(page, "text=ar");
    await status.filter({ hasText: "2 results" }).waitFor();
    assert.deepStrictEqual(await page.getByRole("option").allTextContents(), [
      "Pear",
      "Carrot",
    ]);

    assert.strictEqual(
      await page.getByRole("listbox").locator(".astryx-divider").count(),
      0,
    );

    await search.pressSequentially("zz");
    await status.filter({ hasText: "No results found" }).waitFor();
    await page.getByRole("button", { name: "Clear Search options" }).click();
    await outputIs(page, "text=");
    await focused(page, search);
    assert.strictEqual(await page.getByRole("option").count(), 5);

    await search.pressSequentially("car");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await outputIs(page, "food=carrot");
    await outputIs(page, "text=");
    await focused(page, trigger);

    await page.keyboard.press("Delete");
    await page.waitForTimeout(200);
    await outputIs(page, "food=carrot");
    await page
      .getByRole("button", { name: "Clear Searched food", exact: true })
      .click();
    await outputIs(page, "food=");
  }, 60_000);

  it("hangs off a button of the caller's own, named by the label unless it names itself", async () => {
    const page = await open();
    const trigger = triggerOf(page, "Own food");
    assert.strictEqual(await trigger.textContent(), "Nothing, closed");
    await trigger.press("Enter");
    await focused(page, optionOf(page, /^Apple/u));
    assert.strictEqual(await trigger.getAttribute("aria-expanded"), "true");
    assert.strictEqual(await trigger.textContent(), "Nothing, open");
    const box = await trigger.boundingBox();
    const list = await page.getByRole("listbox").boundingBox();
    assert.isAtLeast(list?.y ?? 0, (box?.y ?? 0) + (box?.height ?? 0));
    await page.keyboard.press("Enter");
    await outputIs(page, "food=apple");
    await focused(page, trigger);
    assert.strictEqual(await trigger.textContent(), "Apple, closed");
    await triggerOf(page, "Pick: Apple").waitFor();
  }, 60_000);

  it("shows its list from the start, but not while read-only", async () => {
    const page = await open();
    assert.strictEqual(await page.getByRole("listbox").count(), 0);
    await page.getByRole("button", { name: "Mount" }).click();
    await page.getByRole("listbox", { name: "Mounted food" }).waitFor();
    await optionOf(page, "Pear").click();
    await outputIs(page, "food=pear");
    assert.strictEqual(
      await page.getByRole("button", { name: "Clear Read-only food" }).count(),
      0,
    );
  }, 60_000);

  it("says it is loading, and what an empty list means once it isn't", async () => {
    const page = await open();
    const loading = triggerOf(page, "Loading food");
    assert.strictEqual(await loading.getAttribute("aria-busy"), "true");
    await loading.click();
    const popup = page.locator(".astryx-selector-popup:not([data-closed])");
    await popup.waitFor();
    assert.strictEqual(await popup.textContent(), "");
    await page.keyboard.press("Escape");
    await popup.waitFor({ state: "detached" });

    await triggerOf(page, "No food").click();
    await popup.waitFor();
    assert.strictEqual(
      await popup.getAttribute("aria-describedby"),
      await page.getByText("The pantry is bare").getAttribute("id"),
    );
  }, 60_000);

  it("rings a ghost selector for the keyboard, not for a mouse click", async () => {
    const page = await open();
    const trigger = triggerOf(page, "Ghost food");
    const outline = () =>
      trigger.evaluate((node) => getComputedStyle(node).outlineStyle);
    await trigger.click();
    await page.getByRole("listbox").waitFor();
    assert.strictEqual(await outline(), "none");
    await page.keyboard.press("Escape");
    await focused(page, trigger);
    assert.strictEqual(await outline(), "solid");
  }, 60_000);

  it("on a phone, picks by touch and keeps the search inside the screen", async () => {
    const page = await open({
      viewport: { width: 360, height: 640 },
      hasTouch: true,
      isMobile: true,
    });
    await triggerOf(page, "Searched food").tap();
    const popup = page.getByRole("dialog", { name: "Searched food" });
    await popup.waitFor();
    const box = await popup.boundingBox();
    assert.isAtLeast(box?.x ?? -1, 0);
    assert.isAtMost((box?.x ?? 0) + (box?.width ?? 999), 360);
    await optionOf(page, "Pear").tap();
    await outputIs(page, "food=pear");
    await popup.waitFor({ state: "hidden" });
  }, 60_000);
});
