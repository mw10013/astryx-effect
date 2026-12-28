import { describe, it } from "@effect/vitest";
import type { Page } from "playwright";

import { clientPages } from "./browser.ts";

const newPage = clientPages("nested-tables");

const stateIs = (page: Page, expected: object) =>
  page.waitForFunction(
    (text) => document.querySelector("output")?.textContent === text,
    JSON.stringify(expected),
    { timeout: 3000 },
  );

describe("A table in another table's panel", () => {
  it("keeps its presses, keys, selection and sort to itself", async () => {
    const page = await newPage();
    page.setDefaultTimeout(5000);
    await page.goto("/", { timeout: 30_000 });
    await page
      .getByRole("button", { name: /expand/iu })
      .first()
      .click();
    const inner = page
      .getByRole("table", { name: "Items of Order o1" })
      .or(page.getByRole("grid", { name: "Items of Order o1" }));
    await inner.waitFor();

    await inner.getByRole("checkbox", { name: "Item a" }).click();
    await stateIs(page, { orders: [], items: ["a"], pressed: [] });

    const innerRow = inner.getByRole("row").filter({ hasText: "Item b" });
    await innerRow.getByRole("gridcell").last().click();
    await stateIs(page, { orders: [], items: ["a"], pressed: ["b"] });

    await innerRow.focus();
    await page.keyboard.press("ArrowDown");
    await page.waitForFunction(() =>
      document.activeElement?.textContent.includes("Item a"),
    );
    await page.keyboard.press("Enter");
    await stateIs(page, { orders: [], items: ["a"], pressed: ["b", "a"] });
    await page.keyboard.press("Space");
    await stateIs(page, { orders: [], items: [], pressed: ["b", "a"] });

    await inner
      .getByRole("columnheader", { name: "Item" })
      .getByRole("button")
      .click();
    await page.waitForFunction(() => {
      const names = [...document.querySelectorAll("tbody tbody tr")].map(
        (row) => row.textContent,
      );
      return names[0]?.includes("Item a");
    });

    await page.getByRole("checkbox", { name: "Order o1" }).click();
    await stateIs(page, { orders: ["o1"], items: [], pressed: ["b", "a"] });
    await page.close();
  }, 60_000);
});
