import { assert, describe, it } from "@effect/vitest";
import type { Page } from "playwright";

import { clientPages } from "./browser.ts";

const newPage = clientPages("table-grouped");

const open = async (width = 1280) => {
  const page = await newPage({ viewport: { width, height: 1000 } });
  page.setDefaultTimeout(5000);
  await page.goto("/", { timeout: 30_000 });
  await row(page, "TASK-1001").waitFor({ timeout: 30_000 });
  return page;
};

const row = (page: Page, id: string) =>
  page.getByRole("row").filter({ hasText: id });

const taskRows = (page: Page) =>
  page.getByRole("row").filter({ hasText: /TASK-/u });

const details = (page: Page) =>
  page.getByRole("complementary", { name: "Task details" });

const focusIsOn = (page: Page, name: string) =>
  page.waitForFunction(
    (expected) =>
      document.activeElement?.getAttribute("aria-label") === expected,
    name,
  );

const pickAction = async (page: Page, id: string, action: string) => {
  await page.getByRole("button", { name: `Actions for ${id}` }).click();
  await page.getByRole("menuitem", { name: action }).click();
};

describe("Grouped issues", () => {
  it("groups by what View Options says, and closes a group", async () => {
    const page = await open();
    await page.getByRole("button", { name: /Todo/u }).click();
    await row(page, "TASK-1004").waitFor({ state: "detached" });
    await row(page, "TASK-1001").waitFor();

    await page.getByRole("button", { name: "View Options" }).click();
    await page.getByRole("radio", { name: "Assignee" }).check();
    await page.getByRole("button", { name: /Olivia Martin/u }).waitFor();
    await row(page, "TASK-1004").waitFor();
    await page.getByRole("radio", { name: "None" }).check();
    await page
      .getByRole("button", { name: /Olivia Martin/u })
      .waitFor({ state: "detached" });
    assert.strictEqual(await taskRows(page).count(), 30);
    await page.close();
  }, 60_000);

  it("keeps only the issues a filter matches", async () => {
    const page = await open();
    const search = page.getByRole("combobox", { name: "Filter issues" });
    await search.click();
    await page.keyboard.type("status is done");
    await page.getByRole("option", { name: "Status is Done" }).click();
    await page.waitForFunction(
      () => !document.body.textContent.includes("TASK-1001"),
    );
    const kept = await taskRows(page).count();
    assert.isAbove(kept, 0);
    assert.strictEqual(
      await taskRows(page)
        .filter({ has: page.getByRole("img", { name: "Done" }) })
        .count(),
      kept,
      "every row left is done",
    );
    await page
      .getByText(`${String(kept)} issue${kept === 1 ? "" : "s"}`)
      .first()
      .waitFor();
    await page.close();
  }, 60_000);

  it("opens an issue from the keyboard, resizes its panel and returns the focus", async () => {
    const page = await open();
    await row(page, "TASK-1004").focus();
    await page.keyboard.press("Enter");
    await details(page)
      .getByRole("heading", { name: "Testing code" })
      .waitFor();
    assert.strictEqual(
      await row(page, "TASK-1004").getAttribute("aria-current"),
      "true",
    );
    const width = async () =>
      Math.round((await details(page).boundingBox())?.width ?? 0);
    const before = await width();
    await page.getByRole("separator", { name: "Resize task details" }).focus();
    await page.keyboard.press("ArrowLeft");
    await page.waitForFunction(
      (old) =>
        Math.round(
          document
            .querySelector('[aria-label="Task details"]')
            ?.getBoundingClientRect().width ?? 0,
        ) > old,
      before,
    );
    await row(page, "TASK-1001").getByText("Update user interface").click();
    await details(page)
      .getByRole("heading", { name: "Update user interface" })
      .waitFor();
    await page.getByRole("button", { name: "Close panel" }).click();
    await details(page).waitFor({ state: "detached" });
    await focusIsOn(page, "Actions for TASK-1001");

    await row(page, "TASK-1004").getByText("Testing code").click();
    await page.getByRole("button", { name: /Todo/u }).click();
    await row(page, "TASK-1004").waitFor({ state: "detached" });
    await page.getByRole("button", { name: "Close panel" }).click();
    await page.waitForFunction(
      () => document.activeElement?.tagName === "H1",
      undefined,
      { timeout: 5000 },
    );
    await page.close();
  }, 60_000);

  it("acts on an issue from its menu without opening it", async () => {
    const page = await open();
    await pickAction(page, "TASK-1002", "Duplicate");
    await page.getByText("Demo: TASK-1002 would be duplicated here").waitFor();
    assert.strictEqual(await details(page).count(), 0);

    await pickAction(page, "TASK-1002", "Delete issue");
    const alert = page.getByRole("alertdialog", { name: "Delete TASK-1002?" });
    await alert.getByRole("button", { name: "Delete issue" }).click();
    await page.getByText("Demo: TASK-1002 would be deleted here").waitFor();
    await alert.waitFor({ state: "hidden" });
    await page.close();
  }, 60_000);

  it("creates an issue from a dialog that starts empty each time", async () => {
    const page = await open();
    const create = page.getByRole("button", { name: "Create issue" });
    const dialog = page.getByRole("dialog", { name: "Create Issue" });
    await create.click();
    await dialog.getByRole("textbox", { name: "Title" }).fill("Fix login");
    await dialog.getByRole("button", { name: "Create", exact: true }).click();
    await page.getByText("“Fix login” would be created here").waitFor();
    await create.click();
    assert.strictEqual(
      await dialog.getByRole("textbox", { name: "Title" }).inputValue(),
      "",
    );
    await page.close();
  }, 60_000);

  it("shows an issue in a sheet on a phone, with nothing past the edge", async () => {
    const page = await open(390);
    await row(page, "TASK-1004").getByText("TASK-1004").click();
    const sheet = page.getByRole("dialog", { name: "Task details" });
    await sheet.getByRole("heading", { name: "Testing code" }).waitFor();
    assert.strictEqual(await details(page).count(), 0);
    await page.keyboard.press("Escape");
    await sheet.waitFor({ state: "hidden" });
    await page.waitForFunction(() =>
      document.activeElement?.textContent.includes("TASK-1004"),
    );
    assert.strictEqual(
      await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      ),
      0,
    );
    await page.close();
  }, 60_000);
});
