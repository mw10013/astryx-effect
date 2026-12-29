import { assert, describe, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";

const newPage = clientPages("typeahead");

describe("Typeahead", () => {
  const open = async () => {
    const page = await newPage();
    await page.goto("/");
    await page.locator("output").waitFor();
    return page;
  };

  it("picks with Enter, shows the token once focus leaves and the text on focus, and clears", async () => {
    const page = await open();
    const output = page.locator("output");
    const field = page.getByRole("combobox", { name: "City", exact: true });
    const box = page.getByRole("group").filter({ has: field });
    const token = box.locator(".astryx-token");
    const textOpacity = () =>
      field.evaluate((input) => getComputedStyle(input).opacity);

    await field.click();
    await page.getByRole("option", { name: "New York" }).waitFor();
    await page.keyboard.type("par");
    await page.keyboard.press("Enter");
    await page.getByRole("listbox").waitFor({ state: "hidden" });
    assert.strictEqual(await output.textContent(), "picked=par");
    assert.strictEqual(await field.inputValue(), "Paris");
    assert.isFalse(await token.isVisible());
    assert.strictEqual(await textOpacity(), "1");

    await field.blur();
    await token.waitFor();
    assert.strictEqual(await token.textContent(), "Paris");
    assert.strictEqual(await textOpacity(), "0");

    await field.focus();
    await token.waitFor({ state: "hidden" });
    assert.strictEqual(await textOpacity(), "1");

    await box.getByRole("button", { name: "Clear selection" }).click();
    assert.strictEqual(await output.textContent(), "picked=none");
    assert.strictEqual(await field.inputValue(), "");
  }, 60_000);

  it("draws no clear button while disabled or read-only", async () => {
    const page = await open();
    for (const name of ["Disabled city", "Read-only city"]) {
      const box = page.getByRole("group").filter({
        has: page.getByRole("combobox", { name, exact: true }),
      });
      assert.strictEqual(await box.locator(".astryx-token").count(), 1);
      assert.strictEqual(await box.getByRole("button").count(), 0);
    }
  }, 60_000);

  it("keeps focus in the field after a pick in a form with a name", async () => {
    const page = await open();
    const field = page.getByRole("combobox", {
      name: "Named city",
      exact: true,
    });
    await field.click();
    await page.keyboard.type("lon");
    await page.keyboard.press("Enter");
    await page.getByRole("listbox").waitFor({ state: "hidden" });
    assert.strictEqual(
      await page.locator("output").textContent(),
      "picked=lon",
    );
    assert.isTrue(
      await field.evaluate((input) => input === document.activeElement),
    );
  }, 60_000);

  it("lists ungrouped items, then each group once, with icons, descriptions and text around the list", async () => {
    const page = await open();
    const field = page.getByRole("combobox", { name: "Grouped city" });
    await field.click();
    const list = page.getByRole("listbox");
    await list.waitFor();
    assert.deepStrictEqual(await list.getByRole("option").allTextContents(), [
      "Remote",
      "Paris",
      "LondonTwo floors",
      "San Francisco",
    ]);
    const europe = list.getByRole("group", { name: "Europe" });
    assert.strictEqual(await europe.getByRole("option").count(), 2);
    const london = europe.getByRole("option", { name: "London" });
    assert.strictEqual(await london.locator("svg").count(), 1);
    assert.strictEqual(await london.getAttribute("aria-disabled"), "true");
    await page.getByText("Offices", { exact: true }).waitFor();
    await page.getByText("Closed offices are dimmed").waitFor();
    assert.strictEqual(await list.getByText("Offices").count(), 0);

    await london.click({ force: true });
    await page.keyboard.type("remo");
    await page.getByRole("status").getByText("1 result").waitFor();
    assert.strictEqual(
      await page.locator("output").textContent(),
      "picked=none",
    );
    await page.keyboard.press("Enter");
    assert.strictEqual(
      await page.locator("output").textContent(),
      "picked=home",
    );
  }, 60_000);
});
