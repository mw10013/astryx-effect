import { assert, describe, it } from "@effect/vitest";
import type { Page } from "playwright";

import { clientPages } from "./browser.ts";

const newPage = clientPages("table-in-layout");

const open = async (width: number) => {
  const page = await newPage({ viewport: { width, height: 500 } });
  await page.goto("/", { timeout: 30_000 });
  await page.getByRole("row", { name: /Task 0/u }).waitFor();
  await page.waitForTimeout(200);
  return page;
};

const boxOf = async (page: Page, selector: string) => {
  const box = await page.locator(selector).first().boundingBox();
  assert.isNotNull(box, selector);
  return { ...box, right: box.x + box.width };
};

const edges = async (page: Page) => {
  const cell = (nth: string) => boxOf(page, `tbody tr:nth-child(2) > ${nth}`);
  const region = await boxOf(page, ".astryx-table-scroll-wrapper");
  const content = await boxOf(page, ".astryx-layout-content");
  const first = await cell(":first-child");
  const last = await cell(":last-child");
  return {
    aboveTable: region.y - content.y,
    start: first.x - region.x,
    end: region.right - last.right,
    startOverlap: first.right - (await cell(":nth-child(2)")).x,
    endOverlap: (await cell(":nth-last-child(2)")).right - last.x,
    toggle: (await boxOf(page, "tbody button")).x,
  };
};

describe("Table in a padded layout", () => {
  it("fills the padding and keeps pinned columns in place when it fits", async () => {
    const page = await open(900);
    const actual = await edges(page);
    assert.strictEqual(actual.aboveTable, 0, "above the table");
    assert.approximately(actual.start, 0, 1, "start column");
    assert.approximately(actual.startOverlap, 0, 1, "start overlap");
    assert.approximately(actual.endOverlap, 0, 1, "end overlap");
    assert.isBelow(actual.toggle, 12, "group toggle");
  }, 60_000);

  it("pins columns to the table's edges when it scrolls sideways", async () => {
    const page = await open(400);
    await page.locator(".astryx-table-scroll-wrapper").evaluate((region) => {
      region.scrollLeft = 80;
    });
    await page.waitForTimeout(100);
    const actual = await edges(page);
    assert.approximately(actual.start, 0, 1, "start column");
    assert.approximately(actual.end, 0, 1, "end column");
    assert.isAbove(actual.startOverlap, 70, "start overlap");
  }, 60_000);
});
