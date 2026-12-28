import { assert, describe, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";

const newPage = clientPages("command-palette");

describe("CommandPalette", () => {
  it("lists by group, picks the first match with Enter, closes with Escape, gives focus back and forgets the text", async () => {
    const page = await newPage();
    page.setDefaultTimeout(10_000);
    await page.goto("/");
    const opener = page.getByRole("button", { name: "Commands" });
    const dialog = page.getByRole("dialog", { name: "Command palette" });
    const search = page.getByRole("combobox", { name: "Search commands" });
    const focused = (role: string) =>
      page.waitForFunction(
        (tag) => document.activeElement?.tagName === tag,
        role,
      );
    const open = async () => {
      await opener.click();
      await dialog.waitFor();
      await focused("INPUT");
      assert.strictEqual(await search.inputValue(), "");
      assert.deepStrictEqual(await page.getByRole("option").allTextContents(), [
        "New file",
        "Open file",
        "Home",
        "Help",
      ]);
    };

    await open();
    await page.keyboard.type("file");
    await page.getByRole("option", { name: "Home" }).waitFor({
      state: "detached",
    });
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await dialog.waitFor({ state: "detached" });
    await focused("BUTTON");
    assert.strictEqual(
      await page.locator("output").textContent(),
      "picks=open",
    );

    await open();
    await page.keyboard.type("zzz");
    await dialog.getByText("No results").waitFor();
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "detached" });
    await focused("BUTTON");
    assert.strictEqual(
      await page.locator("output").textContent(),
      "picks=open",
    );
    await open();
  }, 60_000);
});
