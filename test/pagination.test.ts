import { assert, describe, it } from "@effect/vitest";
import type { Page } from "playwright";

import { clientPages } from "./browser.ts";

const newPage = clientPages("pagination");

const open = async (query: string) => {
  const page = await newPage();
  await page.goto(`/?${query}`);
  await page.locator("output").waitFor({ state: "attached" });
  return page;
};

const shows = (page: Page, text: string) =>
  page.waitForFunction(
    (expected) => document.querySelector("output")?.textContent === expected,
    text,
  );

const news = (page: Page) => page.locator("[aria-live=polite]").textContent();

const focused = (page: Page) =>
  page.evaluate(() => document.activeElement?.getAttribute("aria-label"));

describe("Pagination in a browser", () => {
  it("goes to a typed page on Enter, keeps the focus and announces it", async () => {
    const page = await open("variant=input");
    assert.strictEqual(await news(page), "");
    const box = page.getByLabel("Go to page", { exact: true });
    await box.fill("4");
    await shows(page, "page 2 size 10 sent 0");
    await box.press("Enter");
    await shows(page, "page 4 size 10 sent 1");
    assert.isTrue(await box.evaluate((e) => e === document.activeElement));
    assert.strictEqual(await news(page), "Page 4 of 5");
  }, 60_000);

  it("takes a page out of range as the last one", async () => {
    const page = await open("variant=input");
    const box = page.getByLabel("Go to page", { exact: true });
    await box.fill("99");
    await box.press("Tab");
    await shows(page, "page 5 size 10 sent 1");
    assert.strictEqual(await box.inputValue(), "5");
  }, 60_000);

  it("puts the current page back in an emptied box", async () => {
    const page = await open("variant=input");
    const box = page.getByLabel("Go to page", { exact: true });
    await box.fill("");
    await box.press("Enter");
    await page.waitForFunction(
      () => document.querySelector("input")?.value === "2",
    );
    await shows(page, "page 2 size 10 sent 0");
  }, 60_000);

  it("moves between the dots with the arrow keys, one tab stop for all", async () => {
    const page = await open("variant=dots");
    const dots = page.getByRole("radiogroup", { name: "Page indicators" });
    assert.strictEqual(await dots.getByRole("radio").count(), 5);
    await page.getByRole("button", { name: "Go to previous page" }).focus();
    await page.keyboard.press("Tab");
    assert.strictEqual(await focused(page), "Page 2");
    await page.keyboard.press("ArrowRight");
    await shows(page, "page 3 size 10 sent 1");
    assert.strictEqual(await focused(page), "Page 3");
    await page.keyboard.press("Tab");
    assert.strictEqual(await focused(page), "Go to next page");
  }, 60_000);

  it("offers the page sizes and sends the one chosen", async () => {
    const page = await open("sizes&variant=count");
    await page.getByRole("combobox", { name: "Items per page" }).click();
    await page.getByRole("option", { name: "25" }).click();
    await shows(page, "page 1 size 25 sent 0");
    await page.getByText("1–25 of 50").waitFor();
  }, 60_000);

  it("draws links that keep the focus at the last page", async () => {
    const page = await open("links");
    const next = page.getByRole("link", { name: "Go to next page" });
    assert.strictEqual(await next.getAttribute("href"), "#page-3");
    await page.getByRole("link", { name: "Go to page 4" }).click();
    await shows(page, "page 4 size 10 sent 1");
    assert.isTrue(page.url().endsWith("#page-4"));
    await next.press("Enter");
    await shows(page, "page 5 size 10 sent 2");
    assert.strictEqual(await focused(page), "Go to next page");
    assert.strictEqual(await next.getAttribute("aria-disabled"), "true");
    assert.isNull(await next.getAttribute("href"));
    await next.press("Enter");
    await shows(page, "page 5 size 10 sent 2");
  }, 60_000);

  it("follows the clicked link, not the next page's", async () => {
    const page = await open("links");
    const next = page.getByRole("link", { name: "Go to next page" });
    await next.click();
    await shows(page, "page 3 size 10 sent 1");
    assert.isTrue(page.url().endsWith("#page-3"));
    await next.click();
    await shows(page, "page 4 size 10 sent 2");
    assert.isTrue(page.url().endsWith("#page-4"));
  }, 60_000);

  it("leaves this page alone when a link opens in a new tab", async () => {
    const page = await open("links");
    await page
      .getByRole("link", { name: "Go to page 4" })
      .click({ modifiers: ["ControlOrMeta"] });
    await page.getByRole("link", { name: "Go to page 3" }).click();
    await shows(page, "page 3 size 10 sent 1");
  }, 60_000);
});
