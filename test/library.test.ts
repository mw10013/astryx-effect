import { assert, describe, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";

describe("Library", () => {
  const newPage = clientPages("library");

  const open = async (width: number) => {
    const page = await newPage({ viewport: { width, height: 800 } });
    await page.goto("/");
    return page;
  };

  it("shows a filter picked from the overflow menu, and arrows skip the hidden ones", async () => {
    const page = await open(390);
    await page.getByRole("button", { name: /more categories$/u }).click();
    await page.getByRole("menuitemradio", { name: "Data" }).click();
    const trigger = page.getByRole("button", { name: "Data, more categories" });
    await trigger.and(page.locator(":focus")).waitFor();
    await page.getByRole("heading", { level: 2, name: "Data" }).waitFor();
    assert.strictEqual(
      await page.getByRole("heading", { level: 2 }).count(),
      1,
    );

    await trigger.press("Enter");
    await page
      .getByRole("menuitemradio", { name: "Data", checked: true })
      .waitFor();
    await page.keyboard.press("Escape");

    await page.keyboard.press("Shift+Tab");
    const all = page.getByRole("button", { name: "All", exact: true });
    await all.and(page.locator(":focus")).waitFor();
    await page.keyboard.press("ArrowLeft");
    await page
      .getByRole("group", { name: "Filter by category" })
      .locator("button:not([aria-haspopup]):visible")
      .last()
      .and(page.locator(":focus"))
      .waitFor();
  });

  it("clears an empty result and moves focus to the search", async () => {
    const page = await open(1280);
    const search = page.getByRole("textbox", { name: "Search" });
    await page.getByRole("button", { name: "Forms", exact: true }).click();
    await search.fill("nothing");
    await page.getByText("No results found.").waitFor();
    await page.getByRole("button", { name: "Clear filters" }).click();
    await search.and(page.locator(":focus")).waitFor();
    assert.strictEqual(await search.inputValue(), "");
    await page
      .getByRole("button", { name: "All", exact: true, pressed: true })
      .waitFor();
  });

  it("orders each section by the sort", async () => {
    const page = await open(1280);
    await page.getByRole("button", { name: "A-Z" }).click();
    await page.getByRole("menuitem", { name: "Newest" }).click();
    await page.getByRole("button", { name: "Data", exact: true }).click();
    const names = page.getByRole("heading", { level: 3 });
    await names.first().getByText("Typeahead").waitFor();
    assert.strictEqual(await names.last().textContent(), "Table");
  });
});
