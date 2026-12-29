import { assert, describe, it } from "@effect/vitest";
import type { Page } from "playwright";

import { clientPages } from "./browser.ts";

const newPage = clientPages("grid-focus");

const open = async (url = "/") => {
  const page = await newPage();
  await page.goto(url);
  await page.getByRole("grid", { name: "Seats" }).waitFor();
  return page;
};

/** Each key and the button it leaves focus on. */
const press = async (
  page: Page,
  steps: readonly (readonly [key: string, focused: string])[],
) => {
  for (const [key, focused] of steps) {
    await page.keyboard.press(key);
    await page.waitForFunction(
      (text) => document.activeElement?.textContent === text,
      focused,
      { timeout: 5000 },
    );
  }
};

describe("GridFocus", () => {
  it("moves by key over one tab stop, past a disabled cell", async () => {
    const page = await open();
    assert.strictEqual(await page.getByRole("row").count(), 3);
    assert.strictEqual(await page.getByRole("gridcell").count(), 10);
    await press(page, [
      ["Tab", "before"],
      ["Tab", "1-1"],
      ["ArrowRight", "1-3"],
      ["ArrowDown", "1-7"],
      ["Home", "1-5"],
      ["End", "1-8"],
      ["Control+End", "1-10"],
      ["ArrowUp", "1-6"],
      ["Tab", "after"],
      ["Shift+Tab", "1-6"],
      ["Control+Home", "1-1"],
    ]);
    assert.strictEqual(await page.locator("[tabindex='0']").count(), 1);
  }, 60_000);

  it("follows the grid's direction", async () => {
    const page = await open("/?dir=rtl");
    await press(page, [
      ["Tab", "before"],
      ["Tab", "1-1"],
      ["ArrowLeft", "1-3"],
      ["ArrowRight", "1-1"],
    ]);
  }, 60_000);

  it("enters the cells that answer a move past the edge", async () => {
    const page = await open();
    await press(page, [
      ["Tab", "before"],
      ["Tab", "1-1"],
      ["Control+End", "1-10"],
      ["ArrowRight", "2-1"],
      ["ArrowLeft", "1-10"],
      ["ArrowDown", "2-2"],
      ["ArrowDown", "2-6"],
      ["PageDown", "3-6"],
      ["Shift+PageDown", "13-6"],
      ["PageUp", "12-6"],
      ["Home", "12-5"],
      ["ArrowUp", "12-1"],
      ["ArrowUp", "11-9"],
    ]);
  }, 60_000);

  it("forgets a move past the edge that brought no other page", async () => {
    const page = await open("/?refuse");
    await press(page, [
      ["Tab", "before"],
      ["Tab", "1-1"],
      ["Control+End", "1-10"],
      ["ArrowRight", "1-10"],
      ["Enter", "1-9"],
    ]);
  }, 60_000);

  it("keeps focus on a cell that a press disables", async () => {
    const page = await open();
    await page.getByRole("button", { name: "1-6" }).click();
    await page.locator("[aria-disabled]", { hasText: "1-6" }).waitFor();
    await press(page, [["ArrowRight", "1-7"]]);
  }, 60_000);
});
