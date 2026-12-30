import { assert, describe, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";

const newPage = clientPages("date-range-input");

describe("DateRangeInput", () => {
  const open = async (query = "") => {
    const page = await newPage();
    await page.goto(`/${query}`);
    const output = page.locator("output");
    await output.waitFor();
    const dialog = page.getByRole("dialog", { name: "Choose date range" });
    return {
      page,
      output,
      dialog,
      field: page.getByRole("button", { name: /^Trip dates: /u }),
      clear: page.getByRole("button", { name: "Clear Trip dates" }),
      preset: dialog.getByRole("button", { name: "Last 7 days" }),
      day: (name: string) => dialog.getByRole("button", { name, exact: true }),
      focusOn: (name: string) =>
        page.waitForFunction(
          (text) =>
            (document.activeElement?.getAttribute("aria-label") ??
              document.activeElement?.textContent) === text,
          name,
          { timeout: 2000 },
        ),
    };
  };

  it("picks a range in the calendar, and names the button with it", async () => {
    const { page, output, dialog, field, day } = await open();
    await page.getByText("Trip dates", { exact: true }).click();
    const status = dialog.getByRole("status");
    await status.getByText("Date range calendar opened.").waitFor();
    await day("Tuesday, August 19, 2025").click();
    await status
      .getByText("Start date Tuesday, August 19, 2025. Select an end date.")
      .waitFor();
    await day("Sunday, August 10, 2025").click();
    await dialog.waitFor({ state: "hidden" });
    await page
      .getByRole("status")
      .getByText(
        "Selected range: Sunday, August 10, 2025 to Tuesday, August 19, 2025.",
      )
      .waitFor();
    assert.strictEqual(
      await output.textContent(),
      "range=2025-08-10..2025-08-19",
    );
    assert.strictEqual(
      await field.getAttribute("aria-label"),
      "Trip dates: Aug 10 – Aug 19",
    );
  }, 60_000);

  it("clears, opens on today's month with focus inside, and closes on Escape", async () => {
    const { page, output, dialog, field, clear, day, focusOn } = await open();
    await clear.click();
    await page.getByRole("status").getByText("Date range cleared.").waitFor();
    assert.strictEqual(await output.textContent(), "range=none");
    assert.strictEqual(await clear.count(), 0);
    await field.click();
    await focusOn("Last 7 days");
    await day("Friday, June 20, 2025").waitFor({ timeout: 2000 });
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden", timeout: 2000 });
  }, 60_000);

  it("opens on a control that works while Previous month is at `min`", async () => {
    for (const [max, control] of [
      ["2025-06-30", "Friday, June 20, 2025"],
      ["2025-07-31", "Next month"],
    ] as const) {
      const { field, focusOn } = await open(`?bounded-max=${max}`);
      await field.press("Enter");
      await focusOn(control);
    }
    // Read-only turns the presets off, so none of them comes first.
    const { field, focusOn } = await open("?weekdays&readonly");
    await field.press("Enter");
    await focusOn("Next month");
  }, 60_000);

  it("moves focus to the field's button when the keyboard clears it", async () => {
    const { clear, focusOn } = await open();
    await clear.press("Enter");
    await focusOn("Trip dates: Select date range");
  }, 60_000);

  it("is touched when focus leaves the field, not when it moves into the popover", async () => {
    const { page, field, focusOn } = await open();
    const touched = page.locator("button[data-touched]");
    await field.click();
    await focusOn("Last 7 days");
    await page.keyboard.press("Escape");
    await focusOn("Trip dates: Aug 5 – Aug 7");
    assert.strictEqual(await touched.count(), 0);
    await page.keyboard.press("Shift+Tab");
    await touched.waitFor({ timeout: 2000 });
  }, 60_000);

  it("picks no day `dateConstraints` refuses, but any preset, which closes the popover", async () => {
    const { output, dialog, field, preset, day } = await open("?weekdays");
    await field.click();
    await day("Saturday, June 7, 2025").click({ force: true });
    await day("Friday, June 6, 2025").click();
    await day("Sunday, June 8, 2025").click({ force: true });
    assert.strictEqual(await output.textContent(), "range=none");
    await preset.click();
    await dialog.waitFor({ state: "hidden", timeout: 2000 });
    assert.strictEqual(
      await output.textContent(),
      "range=2025-06-14..2025-06-20",
    );
  }, 60_000);

  it("announces a preset that restores a cleared calendar selection", async () => {
    const { page, field, clear, day, preset, output } = await open();
    const status = page.getByRole("status");
    const selected = status.getByText(
      "Selected range: Saturday, June 14, 2025 to Friday, June 20, 2025.",
    );
    await clear.click();
    await field.click();
    await day("Saturday, June 14, 2025").click();
    await day("Friday, June 20, 2025").click();
    await selected.waitFor();
    await clear.click();
    await status.getByText("Date range cleared.").waitFor();
    await field.click();
    await preset.click();
    assert.strictEqual(
      await output.textContent(),
      "range=2025-06-14..2025-06-20",
    );
    await selected.waitFor({ timeout: 2000 });
  }, 60_000);

  it("draws no clear button and turns presets off while read-only", async () => {
    const { field, clear, preset } = await open("?readonly");
    assert.strictEqual(await field.textContent(), "Aug 5 – Aug 7");
    assert.strictEqual(await clear.count(), 0);
    await field.click();
    await preset.waitFor();
    assert.isTrue(await preset.isDisabled());
  }, 60_000);

  it("shows a zoned range, and opens, on its own days", async () => {
    const { page, field, dialog, day } = await open("?zoned");
    assert.strictEqual(await field.textContent(), "Jun 30 – Jul 2");
    await field.click();
    await dialog.getByRole("grid", { name: "June 2025" }).waitFor({
      timeout: 2000,
    });
    assert.strictEqual(
      await page
        .locator("[data-range-start]:not(:disabled)")
        .getAttribute("aria-label"),
      "Monday, June 30, 2025",
    );
    await day("Wednesday, July 2, 2025")
      .and(page.locator("[data-range-end]"))
      .first()
      .waitFor({ timeout: 2000 });
  }, 60_000);
});
