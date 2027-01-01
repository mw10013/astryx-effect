import { assert, describe, it } from "@effect/vitest";
import { webkit } from "playwright";

import { clientPages } from "./browser.ts";

const newPage = clientPages("date-time-input");
const newWebKitPage = clientPages("date-time-input", webkit);

describe("DateTimeInput", () => {
  const open = async (query = "", createPage = newPage) => {
    const page = await createPage();
    await page.goto(`/${query}`);
    const output = page.locator("output");
    await output.waitFor();
    return {
      page,
      output,
      dialog: page.getByRole("dialog", { name: "Choose date" }),
      date: page.getByRole("textbox", { name: "Starts", exact: true }),
      time: page.getByRole("textbox", { name: "Starts time", exact: true }),
      toggle: page.getByRole("button", { name: "Open calendar" }),
      clear: page.getByRole("button", { name: "Clear Starts" }),
      focusOn: (label: string) =>
        page.waitForFunction(
          (name) => document.activeElement?.getAttribute("aria-label") === name,
          label,
          { timeout: 2000 },
        ),
    };
  };

  it("offers half-hour presets and accepts a typed time between them", async () => {
    const { page, output, time } = await open("?options");
    const clock = page.getByRole("combobox", { name: "Choose Starts time" });
    await clock.press("Enter");
    const list = page.getByRole("listbox");
    await list.waitFor();
    assert.strictEqual(await list.getByRole("option").count(), 48);
    await list.getByRole("option", { name: "2:30 PM", exact: true }).click();
    await list.waitFor({ state: "hidden" });
    assert.strictEqual(await output.textContent(), "date=none time=14:30");
    assert.strictEqual(await time.inputValue(), "2:30 PM");
    await time.fill("2:37 pm");
    await time.press("Enter");
    assert.strictEqual(await output.textContent(), "date=none time=14:37");
  }, 60_000);

  it("hands over a typed time, a typed day and a day from the calendar, clears both, and lets clicks through its closed popover", async () => {
    const { page, output, dialog, date, time, toggle, clear } = await open();
    await time.fill("2:30 pm");
    await time.press("Enter");
    assert.strictEqual(await output.textContent(), "date=none time=14:30");

    await date.fill("6/20/2025");
    await date.press("Enter");
    assert.strictEqual(
      await output.textContent(),
      "date=2025-06-20 time=14:30",
    );

    await toggle.click();
    await dialog
      .getByRole("button", { name: "Monday, June 23, 2025", exact: true })
      .click();
    await dialog.waitFor({ state: "hidden" });
    assert.strictEqual(
      await output.textContent(),
      "date=2025-06-23 time=14:30",
    );

    await page.getByRole("button", { name: "Below" }).click({ timeout: 2000 });

    await clear.click();
    assert.strictEqual(await output.textContent(), "date=none time=none");
    assert.strictEqual(await date.inputValue(), "");
    assert.strictEqual(await time.inputValue(), "");
    assert.strictEqual(await clear.count(), 0);
  }, 60_000);

  it("keeps the field untouched while opening the calendar in WebKit", async () => {
    const { page, time, toggle, focusOn } = await open("", newWebKitPage);
    await time.focus();
    await toggle.click();
    await focusOn("Friday, June 20, 2025");
    assert.strictEqual(await page.locator("input[data-touched]").count(), 0);
  }, 60_000);

  it("is touched when focus leaves the field, not when it moves between the boxes or into the calendar", async () => {
    const { page, date, time, toggle, focusOn } = await open();
    const touched = page.locator("input[data-touched]");
    await date.focus();
    await time.focus();
    await toggle.click();
    await focusOn("Friday, June 20, 2025");
    await page.keyboard.press("Escape");
    await focusOn("Open calendar");
    assert.strictEqual(await touched.count(), 0);
    await page.keyboard.press("Shift+Tab");
    await touched.first().waitFor({ timeout: 2000 });
  }, 60_000);

  it("draws no clear button while read-only", async () => {
    const { time, clear } = await open("?readonly");
    assert.strictEqual(await time.inputValue(), "9:00 AM");
    assert.strictEqual(await clear.count(), 0);
  }, 60_000);
});
