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

const resize = (page: Page, width: number) =>
  page.locator("#box").evaluate((box: HTMLElement, value) => {
    box.style.width = `${String(value)}px`;
  }, width);

/** Waits until the visible items are `names`, and the indicator `more`. */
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

    // The sibling and its gap take 58px. Three items and the indicator need
    // 244px of the rest.
    await resize(page, 301);
    await showsOnly(page, "One Two", "+3");
    await resize(page, 302);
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
      "Cap",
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
});
