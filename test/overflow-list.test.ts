import { assert, describe, it } from "@effect/vitest";
import type { Page } from "playwright";

import { clientPages } from "./browser.ts";

const newPage = clientPages("overflow-list");

const open = async () => {
  const page = await newPage();
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await page.getByLabel("One").waitFor();
  return { page, errors };
};

// The page's sizes, in `overflow-list-client/index.html`.
const GAP = 8;
const ITEM = 60;
const INDICATOR = 40;
const SIBLING = 50;
const ROOM_FOR_THREE = 3 * (ITEM + GAP) + INDICATOR + GAP + SIBLING;

const resize = (page: Page, width: number) =>
  page.locator("#box").evaluate((box: HTMLElement, value) => {
    box.style.width = `${String(value)}px`;
  }, width);

const showsOnly = async (page: Page, names: string, more: string) => {
  const read = () =>
    page.evaluate(() => {
      const isShown = (element: Element) =>
        getComputedStyle(element).visibility === "visible";
      const names = [...document.querySelectorAll("input")]
        .filter(isShown)
        .map((input) => input.ariaLabel);
      const more = [...document.querySelectorAll("[data-more]")]
        .filter(isShown)
        .map((element) => element.textContent);
      return `${names.join(" ")} ${more.join("")}`.trim();
    });
  const expected = `${names} ${more}`.trim();
  const until = Date.now() + 5000;
  while ((await read()) !== expected && Date.now() < until)
    await page.waitForTimeout(20);
  assert.strictEqual(await read(), expected);
};

const reports = async (page: Page, log: string) => {
  await page
    .waitForFunction(
      (expected) => document.querySelector("output")?.textContent === expected,
      log,
      { timeout: 5000 },
    )
    .catch(() => undefined);
  assert.strictEqual(await page.locator("output").textContent(), log);
};

describe("OverflowList", () => {
  it("folds beside a sibling, grows back, and keeps a hidden item's state", async () => {
    const { page, errors } = await open();
    await showsOnly(page, "One Two Three Four Five", "");
    assert.strictEqual(await page.locator("output").textContent(), "");
    await page.getByLabel("Five").fill("kept");
    await page.getByLabel("One").focus();

    await resize(page, ROOM_FOR_THREE - 1);
    await showsOnly(page, "One Two", "+3");
    await resize(page, ROOM_FOR_THREE);
    await showsOnly(page, "One Two Three", "+2");
    await resize(page, 60);
    await showsOnly(page, "", "+5");
    await resize(page, 390);
    await showsOnly(page, "One Two Three Four Five", "");
    assert.strictEqual(await page.getByLabel("Five").inputValue(), "kept");
    await reports(
      page,
      "[Three Four Five] [Four Five] [One Two Three Four Five] []",
    );
    assert.deepStrictEqual(errors, []);
  }, 60_000);

  it("keeps a hidden item out of the tab order", async () => {
    const { page } = await open();
    await resize(page, 262);
    await showsOnly(page, "One Two", "+3");
    await page.getByLabel("Two").focus();
    await page.keyboard.press("Tab");
    assert.strictEqual(
      await page.evaluate(() => document.activeElement?.textContent),
      "+3",
    );
  }, 60_000);

  it("follows a change of its limits or its items", async () => {
    const { page } = await open();
    await page.getByRole("button", { name: "Cap" }).click();
    await showsOnly(page, "One", "+4");
    await page.getByRole("button", { name: "Drop" }).click();
    await showsOnly(page, "Four", "+1");
    await reports(page, "[Two Three Four Five] [One]");
  }, 60_000);

  it("drops a wide indicator's room once fewer items need a narrow one", async () => {
    const { page } = await open();
    await page.getByRole("button", { name: "Many" }).click();
    await showsOnly(page, "N0 N1", "+18");
    // Wide enough that the narrow indicator is the one drawn at the drop.
    await resize(page, 1050);
    await showsOnly(
      page,
      Array.from({ length: 12 }, (_, index) => `N${String(index)}`).join(" "),
      "+8",
    );
    await page.getByRole("button", { name: "Drop" }).click();
    await showsOnly(page, "Four One", "");
    await resize(page, ITEM + GAP + INDICATOR + GAP + SIBLING);
    await showsOnly(page, "Four", "+1");
  }, 60_000);

  it("stays folded in every frame while an item is added", async () => {
    const { page } = await open();
    await resize(page, ROOM_FOR_THREE);
    await showsOnly(page, "One Two Three", "+2");
    const frames = await page.evaluate(async () => {
      const shown = () =>
        [...document.querySelectorAll("input")].filter(
          (input) => getComputedStyle(input).visibility === "visible",
        ).length;
      const add = [...document.querySelectorAll("button")].find(
        (button) => button.textContent === "Add",
      );
      add?.click();
      const counts: number[] = [];
      for (let frame = 0; frame < 20; frame += 1) {
        await new Promise((resolve) => {
          requestAnimationFrame(() => setTimeout(resolve, 0));
        });
        counts.push(shown());
      }
      return counts;
    });
    assert.deepStrictEqual([...new Set(frames)], [3]);
    await showsOnly(page, "One Two Three", "+3");
  }, 60_000);

  it("hides the item in use last, and keeps its focus", async () => {
    const { page, errors } = await open();
    await showsOnly(page, "One Two Three Four Five", "");
    await page.getByLabel("Five").focus();
    await resize(page, ROOM_FOR_THREE);
    await showsOnly(page, "One Two Five", "+2");
    assert.strictEqual(
      await page.evaluate(() => document.activeElement?.ariaLabel),
      "Five",
    );
    await page.getByLabel("One").click();
    await reports(page, "[Three Four]");
    await showsOnly(page, "One Two Five", "+2");
    await resize(page, ROOM_FOR_THREE + 1);
    await showsOnly(page, "One Two Three", "+2");
    assert.deepStrictEqual(errors, []);
    await page.close();
  }, 60_000);

  it("hides a used item that grows wider than the list, not the others", async () => {
    const { page, errors } = await open();
    await page.getByLabel("Five").focus();
    await resize(page, ROOM_FOR_THREE);
    await showsOnly(page, "One Two Five", "+2");
    await page.getByLabel("Five").evaluate((input: HTMLElement) => {
      input.style.width = "300px";
    });
    await showsOnly(page, "One Two Three", "+2");
    assert.deepStrictEqual(errors, []);
    await page.close();
  }, 60_000);

  it("gives the indicator's focus to the first item that comes back", async () => {
    const { page, errors } = await open();
    await resize(page, ROOM_FOR_THREE);
    await showsOnly(page, "One Two Three", "+2");
    await page.locator("[data-more]").focus();
    await resize(page, 400);
    await showsOnly(page, "One Two Three Four Five", "");
    await page.waitForFunction(
      () => document.activeElement?.ariaLabel === "Four",
    );
    await resize(page, ROOM_FOR_THREE);
    await page.getByLabel("One").focus();
    await showsOnly(page, "One Two Three", "+2");
    await resize(page, 400);
    await showsOnly(page, "One Two Three Four Five", "");
    assert.strictEqual(
      await page.evaluate(() => document.activeElement?.ariaLabel),
      "One",
    );
    assert.deepStrictEqual(errors, []);
    await page.close();
  }, 60_000);
});
