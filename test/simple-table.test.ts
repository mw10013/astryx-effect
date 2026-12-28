import { describe, it } from "@effect/vitest";
import type { Page } from "playwright";

import { clientPages } from "./browser.ts";

const newPage = clientPages("simple-table");

const open = async () => {
  const page = await newPage();
  await page.goto("/");
  await page.getByRole("heading", { name: "Members" }).waitFor();
  return page;
};

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

const focused = (page: Page, name: string) =>
  page.waitForFunction((text) => {
    const active = document.activeElement;
    return (active?.getAttribute("aria-label") ?? active?.textContent) === text;
  }, name);

const removeMember = async (page: Page, name: string) => {
  await button(page, `Actions for ${name}`).press("Enter");
  await page.getByRole("menuitem", { name: "Remove member" }).press("Enter");
  await page.getByRole("alertdialog", { name: `Remove ${name}?` }).waitFor();
};

describe("Simple table template", () => {
  it("moves focus to the next row when a confirm removes one", async () => {
    const page = await open();
    await removeMember(page, "Ava Taylor");
    await button(page, "Cancel").press("Enter");
    await focused(page, "Actions for Ava Taylor");
    await removeMember(page, "Ava Taylor");
    await button(page, "Remove").press("Enter");
    await focused(page, "Actions for Charlotte Chen");
    await page.getByText("15 members", { exact: true }).waitFor();
    await removeMember(page, "William Kim");
    await button(page, "Remove").press("Enter");
    await focused(page, "Actions for Sofia Davis");
  }, 60_000);

  it("acts on the selected rows from the toolbar's one tab stop", async () => {
    const page = await open();
    const select = (name: string) =>
      page.getByRole("checkbox", { name: `Select ${name}` }).click();
    await select("Ava Taylor");
    await select("Emma Rodriguez");
    await page.getByText("2 selected", { exact: true }).waitFor();
    await button(page, "Remove").focus();
    await page.keyboard.press("ArrowRight");
    await focused(page, "More bulk actions");
    await page.keyboard.press("Enter");
    await focused(page, "Change role");
    await page.keyboard.press("ArrowRight");
    await focused(page, "Owner");
    await page.keyboard.press("Enter");
    await focused(page, "More bulk actions");
    for (const name of ["Ava Taylor", "Emma Rodriguez"])
      await page
        .getByRole("row", { name })
        .getByText("Owner", { exact: true })
        .waitFor();
    await page.keyboard.press("ArrowRight");
    await focused(page, "Unselect All");
    await page.keyboard.press("Enter");
    await focused(page, "Members");
    await page.getByText("16 members", { exact: true }).waitFor();
  }, 60_000);
});
