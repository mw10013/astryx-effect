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
});
