import { assert, describe, it } from "@effect/vitest";
import type { Page } from "playwright";

import { clientPages } from "./browser.ts";

const newPage = clientPages("table-filter");

const open = async (path: string) => {
  const page = await newPage({ viewport: { width: 1400, height: 800 } });
  page.setDefaultTimeout(5000);
  await page.goto(path, { timeout: 30_000 });
  await page.locator("output").waitFor({ timeout: 30_000 });
  return page;
};

const filtersAre = (page: Page, filters: object) =>
  page.waitForFunction(
    (expected) => document.querySelector("output")?.textContent === expected,
    JSON.stringify(filters),
  );

/** The table's own rows, not those of a date filter's calendar. */
const ROWS = "[aria-label=Jobs] > tbody > tr";

const rowsAre = async (page: Page, names: readonly string[]) => {
  const cells = page.locator(`${ROWS} > td:first-child`);
  await page.waitForFunction(
    ([rows, count]) => document.querySelectorAll(rows).length === count,
    [ROWS, names.length] as const,
  );
  assert.deepStrictEqual(await cells.allTextContents(), names);
};

describe("Table filters", () => {
  it("sends an inline control's change as it is made, and clears it", async () => {
    const page = await open("/?variant=inline");
    const name = page.getByRole("textbox", { name: "Filter Name" });
    await name.click();
    await page.keyboard.type("gut ");
    await filtersAre(page, { name: "gut " });
    await name.fill("gut");
    await rowsAre(page, ["Gutter"]);
    await page.getByRole("button", { name: "Clear Filter Name" }).click();
    await filtersAre(page, {});

    const visits = page.getByRole("textbox", { name: "Filter Visits" });
    await visits.click();
    await page.keyboard.type("2");
    await filtersAre(page, { visits: 2 });
    await rowsAre(page, ["Roof"]);
    await page.getByRole("button", { name: "Clear Filter Visits" }).click();
    await filtersAre(page, {});

    const status = page.getByRole("combobox", { name: "Filter Status" });
    await status.click();
    await page.getByRole("option", { name: "Done" }).click();
    await filtersAre(page, { status: "done" });
    await rowsAre(page, ["Gutter"]);
    await page.getByRole("button", { name: "Clear Filter Status" }).click();
    await filtersAre(page, {});
    assert.strictEqual(
      await page.locator("#sorts").textContent(),
      "0",
      "a control below a sortable heading does not sort",
    );
  }, 60_000);

  it("filters by lists, a date and a time in place", async () => {
    const page = await open("/?variant=inline-compact");
    await page.getByRole("combobox", { name: "Filter Stage" }).click();
    await page.getByRole("option", { name: "Open" }).click();
    await filtersAre(page, { stage: ["open"] });
    await rowsAre(page, ["Roof"]);
    await page.getByRole("option", { name: "Open" }).click();
    await filtersAre(page, {});
    await page.keyboard.press("Escape");

    await page.getByRole("combobox", { name: "Filter Tags" }).click();
    await page.keyboard.type("blue");
    await page.getByRole("option", { name: "blue" }).waitFor();
    await page.keyboard.press("Enter");
    await filtersAre(page, { tags: ["blue"] });
    await rowsAre(page, ["Gutter"]);
    await page.keyboard.press("Backspace");
    await filtersAre(page, {});
    await page.keyboard.press("Escape");

    await page.getByRole("textbox", { name: "Filter Due" }).fill("3/9/2026");
    await page.keyboard.press("Enter");
    await filtersAre(page, { due: "2026-03-09" });
    await rowsAre(page, ["Gutter"]);

    await page.getByRole("textbox", { name: "Filter At" }).fill("9:30 am");
    await page.keyboard.press("Enter");
    await filtersAre(page, { due: "2026-03-09", at: "09:30" });
  }, 60_000);

  it("suggests a text's items, and refuses a time out of the operator's range", async () => {
    const page = await open("/?variant=inline&config");
    await page.getByRole("combobox", { name: "Filter Name" }).click();
    await page.keyboard.type("gu");
    await filtersAre(page, { name: "gu" });
    await page.getByRole("option", { name: "Gutter" }).click();
    await filtersAre(page, { name: "Gutter" });
    await rowsAre(page, ["Gutter"]);
    await page.getByRole("button", { name: "Clear Filter Name" }).click();
    await filtersAre(page, {});

    await page.getByText("days", { exact: true }).waitFor();

    const time = page.getByRole("textbox", { name: "Filter At" });
    await time.fill("8:00 am");
    await page.keyboard.press("Enter");
    await page.locator("[aria-invalid=true]").waitFor();
    await filtersAre(page, {});
    await time.fill("9:30 am");
    await page.keyboard.press("Enter");
    await filtersAre(page, { at: "09:30" });
    assert.strictEqual(await page.locator("[aria-invalid=true]").count(), 0);

    const isShown = async (text: RegExp) => {
      const input = await time.elementHandle();
      await page.waitForFunction(
        ([element, source]) =>
          new RegExp(source, "u").test(
            (element as HTMLInputElement | null)?.value ?? "",
          ),
        [input, text.source] as const,
      );
      await page.locator("[aria-invalid=true]").waitFor({ state: "detached" });
    };
    await time.fill("8:00 am");
    await page.keyboard.press("Enter");
    await page.locator("[aria-invalid=true]").waitFor();
    await filtersAre(page, { at: "09:30" });
    await page.keyboard.press("Tab");
    await isShown(/9:30/u);
    await time.fill("8:00 am");
    await page.keyboard.press("Tab");
    await isShown(/9:30/u);

    await time.fill("8:00 am");
    await page.keyboard.press("Enter");
    await page.locator("[aria-invalid=true]").waitFor();
    await page
      .getByRole("button", { name: "Clear filters" })
      .evaluate((button: HTMLButtonElement) => {
        button.click();
      });
    await filtersAre(page, {});
    await isShown(/^(?!.*\d)/u);

    const popover = await open("/?config");
    await popover.getByRole("button", { name: "Filter At" }).click();
    const dialog = popover.getByRole("dialog", { name: "Filter At" });
    await dialog.getByRole("textbox").fill("8:00 am");
    await popover.keyboard.press("Enter");
    await dialog.locator("[aria-invalid=true]").waitFor();
    assert.isTrue(
      await dialog.getByRole("button", { name: "Apply" }).isDisabled(),
    );
  }, 60_000);

  it("holds a popover's edits until Apply, and Reset clears them", async () => {
    const page = await open("/");
    const funnel = page.getByRole("button", { name: "Filter Tags" });
    await funnel.click();
    const dialog = page.getByRole("dialog", { name: "Filter Tags" });
    await dialog.getByRole("combobox").click();
    await page.keyboard.type("blue");
    await page.getByRole("option", { name: "blue" }).click();
    await dialog.getByRole("button", { name: "Remove blue" }).waitFor();
    await filtersAre(page, {});
    await dialog.getByRole("button", { name: "Apply" }).click();
    await filtersAre(page, { tags: ["blue"] });
    await rowsAre(page, ["Gutter"]);

    await page.getByRole("button", { name: "Filter Due" }).click();
    await page
      .getByRole("dialog", { name: "Filter Due" })
      .getByRole("textbox")
      .fill("3/9/2026");
    await page.keyboard.press("Tab");
    await page.getByRole("button", { name: "Apply" }).click();
    await filtersAre(page, { tags: ["blue"], due: "2026-03-09" });

    await funnel.click();
    await dialog.getByRole("button", { name: "Reset" }).click();
    await filtersAre(page, { due: "2026-03-09" });
  }, 60_000);
});
