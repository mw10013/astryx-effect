import { assert, describe, it } from "@effect/vitest";
import type { Page } from "playwright";

import { clientPages } from "./browser.ts";

const newPage = clientPages("virtual-list");

const listOf = (page: Page, name: string) =>
  page.getByRole("list", { name, exact: true });

/** The second row's computed style, and the space around it. */
const rowLook = (page: Page, name: string) =>
  listOf(page, name)
    .getByRole("listitem")
    .nth(1)
    .evaluate((row) => {
      const before = row.previousElementSibling?.getBoundingClientRect();
      const after = row.nextElementSibling?.getBoundingClientRect();
      const box = row.getBoundingClientRect();
      const styles = [row, ...row.querySelectorAll("*")].map((element) =>
        Object.fromEntries(
          [...getComputedStyle(element)]
            .filter((property) => !property.startsWith("--"))
            .map((property) => [
              property,
              getComputedStyle(element).getPropertyValue(property),
            ]),
        ),
      );
      return {
        styles,
        gapBefore: box.top - (before?.bottom ?? 0),
        gapAfter: (after?.top ?? 0) - box.bottom,
      };
    });

describe("VirtualList", () => {
  it("draws its rows, gaps and dividers as List does", async () => {
    const page = await newPage();
    await page.goto("/");
    await listOf(page, "Virtual 0").waitFor();
    for (const look of [0, 1, 2]) {
      assert.deepStrictEqual(
        await rowLook(page, `Virtual ${String(look)}`),
        await rowLook(page, `List ${String(look)}`),
      );
    }
  }, 60_000);

  it("draws far rows on scroll, few at a time and evenly spaced", async () => {
    const page = await newPage();
    await page.goto("/");
    const list = listOf(page, "Virtual 1");
    const viewport = page.getByRole("group", { name: "Virtual 1" });
    await viewport.evaluate((element) => {
      element.scrollTop = element.scrollHeight / 2;
    });
    await page.waitForFunction(() => {
      const row = document.querySelector(
        '[role="list"][aria-label="Virtual 1"] > li',
      );
      return Number(row?.getAttribute("aria-posinset")) > 2000;
    });
    const rows = await list.getByRole("listitem").evaluateAll((items) =>
      items.map((item) => ({
        height: item.getBoundingClientRect().height,
        divider: getComputedStyle(item).borderBlockEndWidth,
      })),
    );
    assert.isBelow(rows.length, 40);
    assert.strictEqual(new Set(rows.map(({ divider }) => divider)).size, 1);
    assert.strictEqual(new Set(rows.map(({ height }) => height)).size, 1);

    await viewport.press("End");
    const last = list.getByText("Row 5000", { exact: true });
    await last.waitFor();
    assert.strictEqual(
      await list
        .getByRole("listitem")
        .last()
        .evaluate((item) => getComputedStyle(item).borderBlockEndWidth),
      "0px",
    );
  }, 60_000);
});
