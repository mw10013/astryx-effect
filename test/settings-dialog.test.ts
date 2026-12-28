import { assert, describe, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";

describe("SettingsDialog", () => {
  const newPage = clientPages("settings-dialog");

  const openSettings = async () => {
    const page = await newPage();
    await page.goto("/");
    await page.getByRole("button", { name: "Open settings" }).click();
    const dialog = page.getByRole("dialog", { name: "Settings" });
    await dialog.waitFor();
    return { page, dialog };
  };

  it("finds a setting and opens its panel; Escape clears the search before it closes the dialog", async () => {
    const { page, dialog } = await openSettings();
    const search = page.getByRole("combobox", { name: "Search settings" });
    await search.fill("sessions");
    await page.getByRole("option", { name: /^Active sessions/u }).waitFor();
    await page.keyboard.press("Enter");
    await page.getByRole("heading", { name: "Login & security" }).waitFor();
    assert.strictEqual(await search.inputValue(), "");
    await search.fill("no such setting");
    await page.keyboard.press("Escape");
    await page
      .getByRole("navigation")
      .getByRole("button", { name: "Billing" })
      .waitFor();
    assert.isTrue(await dialog.isVisible());
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    await page.locator("button:focus", { hasText: "Open settings" }).waitFor();
  });

  it("closes only the confirmation on Escape, back to the button that opened it", async () => {
    const { page, dialog } = await openSettings();
    await page.getByRole("button", { name: "Privacy" }).click();
    await page.getByRole("button", { name: "Delete", exact: true }).click();
    const confirm = page.getByRole("alertdialog");
    await confirm.waitFor();
    await page.keyboard.press("Escape");
    await confirm.waitFor({ state: "hidden" });
    await page.locator("button:focus", { hasText: "Delete" }).waitFor();
    assert.isTrue(await dialog.isVisible());
  });

  it("rebinds a shortcut and resets it, keeping focus in its row", async () => {
    const { page, dialog } = await openSettings();
    await page.getByRole("button", { name: "Keyboard shortcuts" }).click();
    const chord = (name: string) =>
      page
        .getByRole("button", { name, exact: true })
        .and(page.locator(":focus"));
    await page.getByRole("button", { name: "Mod + K", exact: true }).click();
    const recorder = page
      .getByRole("textbox", { name: "Type a shortcut" })
      .and(page.locator(":focus"));
    await recorder.waitFor();
    await page.keyboard.press("Escape");
    await chord("Mod + K").waitFor();
    assert.isTrue(await dialog.isVisible());
    await page.keyboard.press("Enter");
    await recorder.waitFor();
    await page.keyboard.press("Alt+ArrowUp");
    await chord("Alt + Up").waitFor();
    await page.getByRole("button", { name: "Reset all to defaults" }).click();
    await chord("Mod + K").waitFor();
  });
});
