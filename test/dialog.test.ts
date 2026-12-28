import { assert, describe, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";

const newPage = clientPages("dialog");

const open = async (url = "/") => {
  const page = await newPage();
  page.setDefaultTimeout(10_000);
  await page.goto(url);
  return page;
};

describe("Dialog", () => {
  it("is named by its header, refuses a press outside, and closes by its Close button", async () => {
    const page = await open();
    const dialog = page.getByRole("dialog", {
      name: "Rename",
      exact: true,
    });
    await dialog.waitFor();
    await page.mouse.click(5, 5);
    await page.waitForTimeout(300);
    assert.isTrue(await dialog.isVisible(), "the press closed the dialog");
    await dialog.getByRole("button", { name: "Close" }).click();
    await dialog.waitFor({ state: "detached" });
  }, 60_000);

  it.each([
    ["TextInput", "input", "Name"],
    ["TextArea", "textarea", "Notes"],
  ])(
    "opens with focus on a %s drawn with initialFocus",
    async (_, field, label) => {
      const page = await open(`/?initialFocus=${field}`);
      await page.getByRole("dialog", { name: "Rename" }).waitFor();
      await page.waitForFunction(
        () => document.activeElement !== document.body,
      );
      const isFocused = await page
        .getByRole("textbox", { name: label })
        .evaluate((element) => element === document.activeElement);
      assert.isTrue(isFocused, `focus is not on ${label}`);
    },
    60_000,
  );
});
