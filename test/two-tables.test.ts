import { assert, describe, it } from "@effect/vitest";
import type { Page } from "playwright";

import { clientPages } from "./browser.ts";

const newPage = clientPages("two-tables");

describe("Two tables in one view", () => {
  const open = async (shows: "selection" | "filters" | "sort") => {
    const page = await newPage();
    const crash = page
      .waitForEvent("console", (message) => message.text().includes("ERROR"))
      .then((message) => message.text());
    await page.goto(`/?shows=${shows}`);
    const drawn = page
      .locator("output")
      .waitFor({ state: "attached" })
      .then(() => "drawn");
    assert.strictEqual(await Promise.race([crash, drawn]), "drawn");
    return {
      page,
      people: page.getByRole("table", { name: "people" }),
      pets: page.getByRole("table", { name: "pets" }),
    };
  };

  const sent = (page: Page, events: readonly string[]) =>
    page.waitForFunction(
      (expected) => document.querySelector("output")?.textContent === expected,
      events.join("\n"),
    );

  it("selects rows of the same key in the pressed table only", async () => {
    const { page, people, pets } = await open("selection");
    await pets.getByRole("checkbox", { name: "Select Ada" }).click();
    await sent(page, ['pets ["1"]']);
    await people.getByRole("checkbox", { name: "Select all rows" }).click();
    await sent(page, ['pets ["1"]', 'people ["1","2"]']);
  }, 60_000);

  it("filters a column of the same key in the pressed table only", async () => {
    const { page, pets } = await open("filters");
    await pets.getByRole("button", { name: "Filter Pet" }).click();
    await page.getByRole("textbox", { name: "Filter Pet" }).fill("ada");
    await page.getByRole("button", { name: "Apply" }).click();
    await sent(page, ['pets {"name":"ada"}']);
  }, 60_000);

  it("names a Sort button by its own table's heading, and sorts that table only", async () => {
    const { page, pets } = await open("sort");
    const sort = pets.getByRole("button");
    assert.include(await sort.ariaSnapshot(), 'button "Pet"');
    await sort.click();
    await sent(page, ['pets [{"sortKey":"name","direction":"ascending"}]']);
  }, 60_000);
});
