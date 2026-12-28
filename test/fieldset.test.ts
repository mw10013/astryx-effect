import { assert, describe, it } from "@effect/vitest";
import type { Locator } from "playwright";

import { clientPages } from "./browser.ts";

const newPage = clientPages("fieldset");

const gapBetween = async (upper: Locator, lower: Locator) => {
  const above = await upper.boundingBox();
  const below = await lower.boundingBox();
  return (below?.y ?? 0) - ((above?.y ?? 0) + (above?.height ?? 0));
};

describe("Fieldset", () => {
  it("spaces its fields as FormLayout does, with no browser box of its own", async () => {
    const page = await newPage();
    await page.goto("/");
    const group = page.getByRole("group", { name: "Billing" });
    const fields = group.locator(".astryx-field");
    const formFields = page.locator(".astryx-form-layout .astryx-field");
    await formFields.last().waitFor();
    assert.strictEqual(
      await gapBetween(fields.first(), fields.last()),
      await gapBetween(formFields.first(), formFields.last()),
    );
    assert.deepStrictEqual(
      await group.evaluate((element) => {
        const { borderWidth, padding, margin, minWidth } =
          getComputedStyle(element);
        return { borderWidth, padding, margin, minWidth };
      }),
      { borderWidth: "0px", padding: "0px", margin: "0px", minWidth: "0px" },
    );
  }, 60_000);

  it("names and describes the group, and disables the fields inside", async () => {
    const page = await newPage({ reducedMotion: "reduce" });
    await page.goto("/");
    const group = page.getByRole("group", {
      name: "Billing",
      description: "On every invoice",
    });
    const street = group.getByRole("textbox", { name: "Billing Street" });
    const opacity = () =>
      group
        .locator(".astryx-text-input")
        .first()
        .evaluate((box) => getComputedStyle(box).opacity);
    assert.isTrue(await street.isEnabled());
    assert.strictEqual(await opacity(), "1");

    await page.getByRole("button", { name: "Toggle" }).click();
    await page.locator("fieldset:disabled").waitFor();
    assert.isTrue(await street.isDisabled());
    assert.strictEqual(await opacity(), "0.5");
    assert.isTrue(
      await page.getByRole("textbox", { name: "Shipping Street" }).isEnabled(),
    );
  }, 60_000);
});
