import { assert, describe, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";

const newPage = clientPages("dialog");

const open = async () => {
  const page = await newPage();
  page.setDefaultTimeout(10_000);
  await page.goto("/");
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
});
