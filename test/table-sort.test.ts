import { assert, describe, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";

const newPage = clientPages("table-sort");

describe("Table sort", () => {
  it("sorts from the Sort button, the heading's label and Shift, not a mouse press in the padding", async () => {
    const page = await newPage();
    await page.goto("/");
    const output = page.locator("output");
    await output.waitFor();
    const shows = (text: string) =>
      page.getByText(text, { exact: true }).waitFor();

    const sortName = page.getByRole("button", { name: "Name", exact: true });
    assert.strictEqual(
      await sortName.getAttribute("aria-label"),
      null,
      "the Sort button keeps no label of its own",
    );
    await page
      .getByRole("columnheader", { name: "Name", exact: true })
      .waitFor();

    await sortName.click();
    await shows("name:ascending");
    await page.getByText("Name", { exact: true }).click();
    await shows("name:descending");

    await page
      .getByText("Age", { exact: true })
      .click({ modifiers: ["Shift"] });
    await shows("name:descending,age:ascending");

    const box = await page
      .getByRole("columnheader", { name: "Age", exact: true })
      .boundingBox();
    assert.isNotNull(box);
    if (box !== null) await page.mouse.click(box.x + 2, box.y + 2);
    await page.getByText("Age", { exact: true }).click();
    await shows("age:descending");

    await page
      .getByRole("columnheader", { name: "Stock value", exact: true })
      .waitFor();
    await page.getByRole("button", { name: "About stock value" }).click();
    await shows("age:descending");
    await page
      .getByRole("button", { name: "Stock value", exact: true })
      .click();
    await shows("stock:ascending");
  }, 60_000);
});
