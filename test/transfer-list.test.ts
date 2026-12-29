import { assert, describe, it } from "@effect/vitest";
import type { Page } from "playwright";

import { clientPages } from "./browser.ts";

const newPage = clientPages("transfer-list");

const open = async (hash = "", options = {}) => {
  const page = await newPage(options);
  await page.goto(`/${hash}`);
  await page.getByRole("group", { name: "Columns" }).waitFor();
  return page;
};

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

const isValue = (page: Page, id: string, value: string) =>
  page
    .locator(`output#${id}`, { hasText: new RegExp(`^${value}$`, "u") })
    .waitFor({ timeout: 5000 });

const says = (page: Page, text: string) =>
  page
    .getByRole("status")
    .filter({ hasText: text })
    .waitFor({ state: "attached", timeout: 5000 });

const hasFocus = (page: Page, name: string) =>
  page.waitForFunction(
    (label) => document.activeElement?.getAttribute("aria-label") === label,
    name,
    { timeout: 5000 },
  );

describe("TransferList", () => {
  it("moves options by key, says what moved and keeps focus near", async () => {
    const page = await open();
    assert.strictEqual(
      await page
        .getByRole("group", { name: "Columns" })
        .getAttribute("aria-describedby")
        .then((id) => page.locator(`#${id ?? ""}`).textContent()),
      "Shown in this order.",
    );
    await button(page, "Add Email").focus();
    await page.keyboard.press("Enter");
    await isValue(page, "list", "name status email");
    await says(page, "Email added. 3 items selected.");
    await hasFocus(page, "Add Phone");
    await page.keyboard.press("Space");
    await hasFocus(page, "Add City");
    await page.keyboard.press("Enter");
    await isValue(page, "list", "name status email phone city");
    await page.waitForFunction(
      () => document.activeElement?.role === "searchbox",
    );

    await button(page, "Remove Email").focus();
    await page.keyboard.press("Enter");
    await says(page, "Email removed. 4 items selected.");
    await hasFocus(page, "Remove Phone");
  }, 60_000);

  it("keeps an option that can't move, and says why", async () => {
    const page = await open();
    const remove = button(page, "Remove Name");
    assert.strictEqual(await remove.getAttribute("aria-disabled"), "true");
    await remove.focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await page
      .getByRole("tooltip", { name: "Every table shows the name" })
      .or(page.getByText("Every table shows the name"))
      .first()
      .waitFor();
    await page.keyboard.press("Enter");
    await isValue(page, "list", "name status");
    await button(page, "Clear").click();
    await isValue(page, "list", "name");
    await says(page, "1 item removed.");
    await button(page, "Add all").click();
    await isValue(page, "list", "name email status phone city");
    await says(page, "4 items added.");
  }, 60_000);

  it("says nothing while the value stays", async () => {
    const page = await open("#refuse");
    await button(page, "Add Email").click();
    await page.waitForTimeout(300);
    await isValue(page, "list", "name status");
    assert.isEmpty(
      (await page.locator("[role=status]").allTextContents()).join("").trim(),
    );
    await hasFocus(page, "Add Email");
  }, 60_000);

  it("counts what the caller applied", async () => {
    const page = await open("#capped");
    await button(page, "Add Email").click();
    await isValue(page, "list", "name email");
    await says(page, "Email added. 2 items selected.");
  }, 60_000);

  it("draws a value that repeats an option once", async () => {
    const page = await open("#repeated");
    assert.strictEqual(await button(page, "Remove Name").count(), 1);
    await button(page, "Reorder Status").waitFor();
  }, 60_000);

  it("refuses moves while busy, on buttons that keep focus", async () => {
    const page = await open("#busy");
    const add = button(page, "Add Email");
    assert.strictEqual(await add.getAttribute("aria-busy"), "true");
    await add.focus();
    await page.keyboard.press("Enter");
    await isValue(page, "list", "name status");
    await hasFocus(page, "Add Email");
  }, 60_000);

  it("searches both sides and pauses the reordering", async () => {
    const page = await open();
    const search = page.getByRole("searchbox", { name: "Search Columns" });
    await button(page, "Reorder Status").waitFor();
    await search.fill("contact");
    await says(page, "2 items found.");
    await button(page, "Add City").waitFor();
    await button(page, "Add Email").waitFor({ state: "detached" });
    await page.getByText("No results", { exact: true }).waitFor();
    await search.fill("away");
    await button(page, "Remove Status").waitFor();
    assert.strictEqual(await button(page, "Reorder Status").count(), 0);
    await search.fill("zzz");
    await says(page, "No results");
    await button(page, "Clear Search Columns").click();
    await button(page, "Reorder Status").waitFor();
    await page.waitForFunction(
      () => document.activeElement?.role === "searchbox",
    );
    assert.strictEqual(await search.inputValue(), "");
  }, 60_000);

  it("reorders the selected side by key and by pointer", async () => {
    const page = await open();
    await button(page, "Reorder Status").focus();
    for (const key of ["Enter", "ArrowUp"]) await page.keyboard.press(key);
    await says(page, "Status, position 1 of 2");
    await page.keyboard.press("Enter");
    await isValue(page, "list", "status name");

    const from = await button(page, "Reorder Status").boundingBox();
    assert.isNotNull(from);
    await page.mouse.move(from.x + 8, from.y + 8);
    await page.mouse.down();
    await page.mouse.move(from.x + 8, from.y + 52, { steps: 6 });
    // The copy that follows the pointer is not a second Remove button.
    assert.strictEqual(await button(page, "Remove Status").count(), 1);
    await page.mouse.up();
    await isValue(page, "list", "name status");
  }, 60_000);

  it("stacks on a phone, where a tap moves an option", async () => {
    const page = await open("", {
      viewport: { width: 390, height: 800 },
      hasTouch: true,
      isMobile: true,
    });
    const selected = await page
      .getByRole("group", { name: "Selected" })
      .boundingBox();
    const available = await page
      .getByRole("group", { name: "Available" })
      .boundingBox();
    assert.isNotNull(selected);
    assert.isNotNull(available);
    assert.isAtLeast(available.y, selected.y + selected.height);
    await button(page, "Add City").tap();
    await isValue(page, "list", "name status city");
  }, 60_000);
});

describe("TransferListSelector", () => {
  const trigger = (page: Page, label: string) =>
    page.getByRole("button", { name: new RegExp(`^${label} `, "u") });
  const popup = (page: Page) => page.getByRole("dialog");

  it("emits each move, or the draft on Apply", async () => {
    const page = await open();
    await trigger(page, "immediate").click();
    await popup(page).getByRole("button", { name: "Add Email" }).click();
    await isValue(page, "selector", "name status email");
    await page.keyboard.press("Escape");
    await popup(page).waitFor({ state: "detached" });

    await trigger(page, "staged").click();
    await popup(page).getByRole("button", { name: "Remove Status" }).click();
    await popup(page).getByRole("button", { name: "Add Status" }).waitFor();
    await isValue(page, "selector", "name status email");
    await popup(page).getByRole("button", { name: "Apply" }).click();
    await popup(page).waitFor({ state: "detached" });
    await isValue(page, "selector", "name email");
    await page.waitForFunction(
      () => document.activeElement?.textContent === "2 selected",
    );
  }, 60_000);

  it("stays closed, without its draft, after it was disabled", async () => {
    const page = await open();
    const toggle = button(page, "Toggle later");
    await toggle.click();
    await trigger(page, "staged").click();
    await popup(page).getByRole("button", { name: "Add Email" }).click();
    await popup(page).getByRole("button", { name: "Remove Email" }).waitFor();
    await popup(page).waitFor({ state: "detached" });

    await toggle.click();
    const search = page.getByRole("searchbox", { name: "Search Columns" });
    await search.focus();
    await page
      .locator('[aria-disabled="true"], :disabled', { hasText: "2 selected" })
      .first()
      .waitFor({ state: "detached" });
    await page.waitForTimeout(300);
    await page.keyboard.type("def");
    assert.strictEqual(await search.inputValue(), "def");
    assert.strictEqual(await popup(page).count(), 0);
    await trigger(page, "staged").click();
    await popup(page).getByRole("button", { name: "Add Email" }).waitFor();
  }, 60_000);

  it("drops the draft and the search when it closes", async () => {
    const page = await open();
    for (const close of ["Cancel", "Escape"]) {
      await trigger(page, "staged").click();
      await popup(page).getByRole("searchbox").fill("email");
      await popup(page).getByRole("button", { name: "Add Email" }).focus();
      await page.keyboard.press("Enter");
      await popup(page).getByRole("button", { name: "Remove Email" }).waitFor();
      if (close === "Escape") {
        // Focus on a button that leaves with the draft still goes back.
        await popup(page).getByRole("button", { name: "Remove Email" }).focus();
        await page.keyboard.press("Escape");
      } else await popup(page).getByRole("button", { name: close }).click();
      await popup(page).waitFor({ state: "detached" });
      await isValue(page, "selector", "name status");
      await page.waitForFunction(
        () => document.activeElement?.textContent === "2 selected",
      );
    }
    await trigger(page, "staged").click();
    assert.strictEqual(
      await popup(page).getByRole("searchbox").inputValue(),
      "",
    );
    await popup(page).getByRole("button", { name: "Add Email" }).waitFor();
  }, 60_000);
});
