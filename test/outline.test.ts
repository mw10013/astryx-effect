import { assert, describe, it } from "@effect/vitest";
import type { Page } from "playwright";

import { clientPages } from "./browser.ts";

const newPage = clientPages("outline");

const isReading = async (page: Page, id: string) => {
  await page.locator(`a[aria-current=location][href="#${id}"]`).waitFor();
  assert.strictEqual(await page.locator("[aria-current]").count(), 1);
};

const scrollTo = (page: Page, isBoxed: boolean, top: number) =>
  page.evaluate(
    ([boxed, y]) => {
      const scroller = boxed
        ? document.querySelector("#article")
        : document.documentElement;
      scroller?.scrollTo(0, y);
    },
    [isBoxed, top] as const,
  );

describe("Outline", () => {
  it.each([
    ["the page", "/", false],
    ["a container beside it", "/?boxed", true],
  ] as const)(
    "marks the section being read in %s, and a pressed one",
    async (_name, url, isBoxed) => {
      const page = await newPage({ viewport: { width: 800, height: 400 } });
      await page.goto(url);
      await isReading(page, "intro");
      await scrollTo(page, isBoxed, 550);
      await isReading(page, "intro");
      await scrollTo(page, isBoxed, 562);
      await isReading(page, "usage");
      await scrollTo(page, isBoxed, 5000);
      await isReading(page, "help");

      const examples = page.getByRole("link", { name: "examples" });
      await examples.click();
      await isReading(page, "examples");
      await page.getByRole("link", { name: "intro" }).press("Enter");
      await isReading(page, "intro");
      await examples.click();
      await isReading(page, "examples");
      await scrollTo(page, isBoxed, 700);
      await isReading(page, "usage");
      await scrollTo(page, isBoxed, 5000);
      await isReading(page, "help");
    },
    60_000,
  );
});

it("reads and follows headings as the content changes", async () => {
  const page = await newPage();
  await page.goto("/?observe");
  const outline = page.getByRole("navigation", { name: "Table of contents" });
  const news = outline.getByRole("link", { name: "News" });
  await news.waitFor();
  assert.equal(
    await outline.getByRole("link", { name: "Untargetable" }).count(),
    0,
  );
  await page.getByRole("button", { name: "Add section" }).click();
  const followUp = outline.getByRole("link", { name: "Follow-up" });
  await followUp.waitFor();
  await news.waitFor({ state: "detached" });
  assert.equal(
    await outline.getByRole("link", { name: "Updates" }).getAttribute("href"),
    "#updates",
  );
  await isReading(page, "updates");
  await followUp.press("Enter");
  await page.waitForFunction(
    () => document.querySelector("output")?.textContent === "follow-up%20notes",
  );
  await page.locator('[id="follow-up%20notes"]:target').waitFor();
}, 60_000);
