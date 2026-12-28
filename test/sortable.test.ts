import { assert, describe, it } from "@effect/vitest";
import type { Page } from "playwright";

import { clientPages } from "./browser.ts";

const newPage = clientPages("sortable");

const handle = (page: Page, name: string) =>
  page.getByRole("button", { name: `Reorder ${name}`, exact: true });

const centerOf = async (locator: ReturnType<Page["locator"]>) => {
  const box = await locator.boundingBox();
  if (box === null) throw new Error("not drawn");
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

const waitForText = (page: Page, selector: string, text: string) =>
  page.waitForFunction(
    ([at, expected]) => document.querySelector(at)?.textContent === expected,
    [selector, text] as const,
  );

const pressHandle = async (page: Page, name: string, keys: string[]) => {
  await handle(page, name).focus();
  for (const key of ["Enter", ...keys]) await page.keyboard.press(key);
};

describe("SortableList", () => {
  it("reorders by dragging a row and by its handle's keys", async () => {
    const page = await newPage();
    await page.goto("/");
    const from = await centerOf(page.getByText("Apple", { exact: true }));
    const to = await centerOf(handle(page, "Cherry"));
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x, to.y + 4, { steps: 5 });
    // The copy draws though the row's end slot holds a component.
    await page.locator("[popover][inert]", { hasText: "Apple" }).waitFor();
    const line = await page
      .locator('[data-drop-position="after"]')
      .evaluate((row) => {
        const { backgroundColor, display, height } = getComputedStyle(
          row,
          "::after",
        );
        return { text: row.textContent, display, height, backgroundColor };
      });
    assert.include(line.text, "Cherry");
    assert.strictEqual(line.display, "block");
    assert.strictEqual(line.height, "2px");
    assert.notStrictEqual(line.backgroundColor, "rgba(0, 0, 0, 0)");
    await page.mouse.up();
    await waitForText(page, "#fruit", "Banana, Cherry, Apple");

    await pressHandle(page, "Apple", ["ArrowUp"]);
    await page
      .getByRole("status")
      .filter({ hasText: "Apple, position 2 of 3" })
      .waitFor();
    await page.keyboard.press("Enter");
    await waitForText(page, "#fruit", "Banana, Apple, Cherry");
  }, 60_000);
});

describe("SortableGroup", () => {
  it("moves a row into an empty list and back", async () => {
    const page = await newPage();
    await page.goto("/");
    const from = await centerOf(handle(page, "Write"));
    const to = await centerOf(page.getByRole("list", { name: "done" }));
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(to.x, to.y, { steps: 5 });
    await page.mouse.up();
    await waitForText(page, "#lists", "Test | Write");

    await pressHandle(page, "Write", ["ArrowLeft"]);
    await page
      .getByRole("status")
      .filter({ hasText: "Write, position 1 of 2 in todo" })
      .waitFor();
    await page.keyboard.press("Enter");
    await waitForText(page, "#lists", "Write, Test | ");
  }, 60_000);
});
