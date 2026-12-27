import { assert, describe, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";

const newPage = clientPages("focus-keys");

describe("A control's focus", () => {
  it("stays when a sibling before the control comes or goes", async () => {
    const page = await newPage();
    await page.goto("/");
    const keepsFocus = async (name: string, key: string, sibling: string) => {
      const button = page.getByRole("button", { name, exact: true });
      await button.focus();
      await page.keyboard.press(key);
      await page.getByText(sibling).waitFor({ state: "attached" });
      return button.evaluate((el) => el === document.activeElement);
    };
    assert.deepStrictEqual(
      {
        listItem: await keepsFocus("Done", "Enter", "Finished"),
        tableSort: await keepsFocus("Age", "Shift+Enter", "Priority 2 of 2"),
      },
      { listItem: true, tableSort: true },
    );
  }, 60_000);
});
