import { assert, describe, it } from "@effect/vitest";
import type { BrowserContextOptions, Locator, Page } from "playwright";

import type { FilterValue } from "#astryx-effect/powerSearchConfig.ts";

import { clientPages, overlapTests } from "./browser.ts";

overlapTests();
const newPage = clientPages("power-search");

const open = async (path = "/", options: BrowserContextOptions = {}) => {
  const page = await newPage(options);
  page.setDefaultTimeout(5000);
  await page.goto(path, { timeout: 30_000 });
  await page
    .locator("#filters")
    .waitFor({ state: "attached", timeout: 30_000 });
  return page;
};

const searchOf = (page: Page) =>
  page.getByRole("combobox", { name: "Jobs", exact: true });

const tokenOf = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name, exact: true });

const valueAfter = async (page: Page, count: number): Promise<FilterValue> => {
  await page.waitForFunction(
    (expected) =>
      (
        JSON.parse(
          document.querySelector("#filters")?.textContent ?? "[]",
        ) as unknown[]
      ).length === expected,
    count,
  );
  const filters = JSON.parse(
    (await page.locator("#filters").textContent()) ?? "[]",
  ) as readonly { readonly value: FilterValue }[];
  const last = filters.at(-1);
  if (last === undefined) throw new Error("no filter");
  return last.value;
};

const isFocused = async (locator: Locator) => {
  await locator.waitFor();
  await locator
    .page()
    .waitForFunction(
      (element) => element === document.activeElement,
      await locator.elementHandle(),
    );
};

const valueField = (page: Page, role: "textbox" | "combobox" = "textbox") =>
  page
    .getByRole("dialog")
    .getByRole(role, { name: /^(?:Value|Values|Entities)$/u });

const apply = (page: Page) =>
  page.getByRole("dialog").getByRole("button", { name: "Apply" });

const add = async (page: Page, field: string) => {
  await searchOf(page).click();
  await page.keyboard.type(field);
  const option = page.getByRole("option", { name: field, exact: true });
  await option.waitFor();
  while ((await option.getAttribute("data-highlighted")) === null)
    await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await page.getByRole("dialog", { name: field }).waitFor();
};

describe("PowerSearch", () => {
  it("adds, edits and removes a filter by keyboard alone", async () => {
    const page = await open();
    await add(page, "Title");
    await isFocused(valueField(page));
    await page.keyboard.type("roof");
    await page.keyboard.press("Enter");
    assert.deepStrictEqual(await valueAfter(page, 1), {
      type: "string",
      value: "roof",
    });
    await page.getByRole("dialog").waitFor({ state: "hidden" });
    await isFocused(searchOf(page));

    const token = tokenOf(page, "Title: contains roof");
    assert.strictEqual(await token.getAttribute("aria-haspopup"), "dialog");
    assert.strictEqual(await token.getAttribute("aria-expanded"), "false");
    await token.focus();
    await page.keyboard.press("Enter");
    await page.getByRole("dialog", { name: "Title: contains roof" }).waitFor();
    assert.strictEqual(await token.getAttribute("aria-expanded"), "true");
    await isFocused(valueField(page));
    await page.keyboard.press("End");
    await page.keyboard.type("ing");
    await page.keyboard.press("Enter");
    await tokenOf(page, "Title: contains roofing").waitFor();
    assert.strictEqual(
      await page.locator("#change").textContent(),
      "add 0 edit 0",
    );

    await isFocused(searchOf(page));
    await page.keyboard.press("Backspace");
    await page.locator("#change", { hasText: "remove 0" }).waitFor();
    assert.strictEqual(await page.locator("#filters").textContent(), "[]");
  }, 60_000);

  it("leaves the filters alone on Escape and Cancel, and removes one from its editor", async () => {
    const page = await open();
    await add(page, "Title");
    await isFocused(valueField(page));
    await page.keyboard.type("x");
    await page.keyboard.press("Escape");
    await page.getByRole("dialog").waitFor({ state: "hidden" });
    await isFocused(searchOf(page));
    assert.strictEqual(await page.locator("#filters").textContent(), "[]");

    await add(page, "Title");
    assert.strictEqual(await apply(page).isDisabled(), true);
    await isFocused(valueField(page));
    await page.keyboard.type("x");
    await page.getByRole("button", { name: "Cancel" }).click();
    await page.getByRole("dialog").waitFor({ state: "hidden" });
    await isFocused(searchOf(page));
    assert.strictEqual(await page.locator("#filters").textContent(), "[]");

    await add(page, "Title");
    await isFocused(valueField(page));
    await page.keyboard.type("x");
    await apply(page).click();
    await tokenOf(page, "Title: contains x").click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: /delete|remove/iu })
      .click();
    await page.locator("#change", { hasText: "remove 0" }).waitFor();
    await page.getByRole("dialog").waitFor({ state: "hidden" });
    await isFocused(searchOf(page));
  }, 60_000);

  it("adds a complete filter straight from the list", async () => {
    const page = await open();
    await searchOf(page).click();
    await page.keyboard.type("status is done");
    await page.getByRole("option", { name: "Status is Done" }).click();
    assert.deepStrictEqual(await valueAfter(page, 1), {
      type: "enum",
      value: "done",
    });
    assert.strictEqual(await page.getByRole("dialog").count(), 0);
  }, 60_000);

  it("resets the value when the operator changes its kind", async () => {
    const page = await open();
    await add(page, "Status");
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("combobox", { name: "Operator" }).click();
    await page.getByRole("option", { name: "is any of" }).click();
    await valueField(page, "combobox").click();
    await page.getByRole("option", { name: "Open" }).click();
    await page.getByRole("option", { name: "Done" }).click();
    await page.keyboard.press("Escape");
    await dialog.waitFor();
    await apply(page).click();
    assert.deepStrictEqual(await valueAfter(page, 1), {
      type: "enum_list",
      value: ["open", "done"],
    });
  }, 60_000);

  it("edits numbers, times and dates", async () => {
    const page = await open();
    await add(page, "Quote");
    await isFocused(valueField(page));
    await page.keyboard.type("1250");
    await page.keyboard.press("Enter");
    assert.deepStrictEqual(await valueAfter(page, 1), {
      type: "float",
      value: 1250,
    });

    await add(page, "Starts");
    const time = page
      .getByRole("dialog")
      .getByRole("textbox", { name: "Time" });
    await isFocused(time);
    await page.keyboard.type("8:00 am");
    await page.keyboard.press("Tab");
    await page.waitForFunction(() =>
      [...document.querySelectorAll("button")].some(
        ({ textContent, disabled }) => textContent === "Apply" && disabled,
      ),
    );
    await time.fill("9:30 am");
    await page.keyboard.press("Enter");
    assert.deepStrictEqual(await valueAfter(page, 2), {
      type: "time",
      value: "09:30",
    });

    await add(page, "Due");
    const day = page.getByRole("dialog").getByRole("textbox").first();
    await isFocused(day);
    await page.keyboard.type("3/9/2026");
    await page.keyboard.press("Enter");
    assert.deepStrictEqual(await valueAfter(page, 3), {
      type: "date_absolute",
      unixSeconds: 1_773_028_800,
    });
    await tokenOf(page, /^Due: .*Mar 9, 2026/u).waitFor();
  }, 60_000);

  it("edits a date with a time, and a relative date saves as it is picked", async () => {
    const page = await open();
    await add(page, "Seen");
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("textbox", { name: "Date" }).fill("3/9/2026");
    await page.keyboard.press("Tab");
    await dialog.getByRole("textbox", { name: "Time" }).fill("9:30 am");
    await page.keyboard.press("Tab");
    await apply(page).click();
    assert.deepStrictEqual(await valueAfter(page, 1), {
      type: "date_absolute",
      unixSeconds: 1_773_063_000,
    });

    await add(page, "Seen");
    await dialog.getByRole("combobox", { name: "Operator" }).click();
    await page.getByRole("option", { name: "since" }).click();
    await dialog.getByRole("combobox", { name: "Relative date" }).click();
    await page.getByRole("option").first().click();
    const value = await valueAfter(page, 2);
    assert.strictEqual(value.type, "date_relative");
    await dialog.waitFor({ state: "hidden" });
  }, 60_000);

  it("picks lists of text and of entities, and asks the page for values", async () => {
    const page = await open();
    await add(page, "Tags");
    const tags = valueField(page, "combobox");
    await isFocused(tags);
    await page.keyboard.type("red");
    await page.keyboard.press("Enter");
    await page.keyboard.type("blue");
    await page.keyboard.press("Enter");
    await apply(page).click();
    assert.deepStrictEqual(await valueAfter(page, 1), {
      type: "string_list",
      value: ["red", "blue"],
    });

    await add(page, "Owner");
    await isFocused(valueField(page, "combobox"));
    await page.keyboard.type("bo");
    await page.locator("#query", { hasText: "owner is bo" }).waitFor();
    await page.getByRole("option", { name: "Bob" }).click();
    await apply(page).click();
    assert.deepStrictEqual(await valueAfter(page, 2), {
      type: "entity_list",
      value: [{ id: "bob", label: "Bob" }],
    });
  }, 60_000);

  it("draws a config's own editor and reads its text in the token", async () => {
    const page = await open();
    await add(page, "Color");
    const color = page.getByRole("textbox", { name: "Color" });
    await isFocused(color);
    await page.keyboard.type("teal");
    await page.keyboard.press("Enter");
    assert.deepStrictEqual(await valueAfter(page, 1), {
      type: "custom",
      value: "teal",
    });
    await tokenOf(page, "Color: is TEAL").waitFor();
  }, 60_000);

  it("builds a group of filters in a tree", async () => {
    const page = await open();
    await add(page, "Group");
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: "+ Add filter" }).focus();
    await page.keyboard.press("Enter");
    const rows = dialog.getByRole("treeitem", { name: /Field/u });
    const value = rows.nth(0).getByRole("textbox", { name: "Value" });
    await value.click();
    await page.keyboard.type("a roof");
    await page.keyboard.press("Home");
    await page.keyboard.press("Delete");
    await page.keyboard.press("Delete");
    assert.strictEqual(await value.inputValue(), "roof");
    assert.strictEqual(await apply(page).isDisabled(), false);
    await dialog.getByRole("button", { name: "+ Add filter" }).click();
    await rows.nth(1).waitFor();
    assert.strictEqual(await apply(page).isDisabled(), true);
    await rows.nth(1).getByRole("combobox", { name: "Field" }).click();
    await page.getByRole("option", { name: "Urgent" }).click();
    await apply(page).click();
    assert.deepStrictEqual(await valueAfter(page, 1), {
      type: "nested",
      value: [
        {
          field: "title",
          operator: "contains",
          value: { type: "string", value: "roof" },
        },
        { field: "urgent", operator: "is_true", value: { type: "empty" } },
      ],
    });
  }, 60_000);

  it("keeps a read-only filter from Backspace, clear and its editor", async () => {
    const page = await open("/?locked");
    assert.strictEqual(await tokenOf(page, "Status: is Open").count(), 0);
    await add(page, "Title");
    await isFocused(valueField(page));
    await page.keyboard.type("x");
    await page.keyboard.press("Enter");
    await valueAfter(page, 2);
    await page.getByRole("button", { name: /clear/iu }).click();
    await page
      .getByRole("status")
      .filter({ hasText: "Editable filters removed" })
      .waitFor({ state: "attached" });
    assert.deepStrictEqual(await valueAfter(page, 1), {
      type: "enum",
      value: "open",
    });
    await searchOf(page).focus();
    await page.keyboard.press("Backspace");
    await page.waitForTimeout(100);
    await valueAfter(page, 1);
  }, 60_000);

  it("opens another token's editor while one is open", async () => {
    const page = await open();
    for (const text of ["a", "b"]) {
      await add(page, "Title");
      await isFocused(valueField(page));
      await page.keyboard.type(text);
      await page.keyboard.press("Enter");
      await tokenOf(page, `Title: contains ${text}`).waitFor();
    }
    await tokenOf(page, "Title: contains a").click();
    await page.getByRole("dialog", { name: "Title: contains a" }).waitFor();
    await tokenOf(page, "Title: contains b").click();
    await page.getByRole("dialog", { name: "Title: contains b" }).waitFor();
    assert.strictEqual(await valueField(page).inputValue(), "b");
    await isFocused(valueField(page));
  }, 60_000);

  it("announces the result count as it changes", async () => {
    const page = await open();
    const status = page.getByRole("status").filter({ hasText: "results" });
    assert.strictEqual(await status.textContent(), "10 results");
    await searchOf(page).click();
    await page.keyboard.type("status is done");
    await page.getByRole("option", { name: "Status is Done" }).click();
    await status.filter({ hasText: "9 results" }).waitFor();
  }, 60_000);

  it("closes the editor when the app removes its filter", async () => {
    const page = await open();
    await add(page, "Title");
    await isFocused(valueField(page));
    await page.keyboard.type("a");
    await page.keyboard.press("Enter");
    const token = tokenOf(page, "Title: contains a");
    await token.click();
    await page.getByRole("dialog").waitFor();
    const drop = page.getByRole("button", { name: "Drop first" });
    await drop.evaluate((button: HTMLButtonElement) => {
      button.click();
    });
    await page.getByRole("dialog").waitFor({ state: "hidden" });
    await add(page, "Title");
    await isFocused(valueField(page));
    await page.keyboard.type("a");
    await page.keyboard.press("Enter");
    await token.waitFor();
    await page.getByRole("dialog").waitFor({ state: "hidden" });
  }, 60_000);

  it("reports an edit when a filter with no value is pressed", async () => {
    const page = await open();
    await searchOf(page).click();
    await page.keyboard.type("Urgent");
    await page.getByRole("option", { name: "Urgent", exact: true }).click();
    await valueAfter(page, 1);
    await tokenOf(page, /^Urgent/u).click();
    await page.locator("#change", { hasText: "add 0 edit 0" }).waitFor();
    assert.strictEqual(await page.getByRole("dialog").count(), 0);
  }, 60_000);
});

const PHONE: BrowserContextOptions = {
  viewport: { width: 390, height: 780 },
  hasTouch: true,
  isMobile: true,
};

describe("PowerSearch on a phone", () => {
  const field = (page: Page) => page.getByRole("button", { name: /^Jobs/u });
  const sheet = (page: Page, name: string) =>
    page.getByRole("dialog", { name, exact: true });
  const press = (page: Page, sheetName: string, name: string) =>
    sheet(page, sheetName).getByRole("button", { name, exact: true }).tap();
  const filtersOf = (page: Page) => page.locator("#filters").textContent();

  it("adds filters in sheets, and sends them on Done", async () => {
    const page = await open("/", PHONE);
    assert.strictEqual(await searchOf(page).count(), 0);
    await field(page).tap();
    await sheet(page, "Add filter").waitFor();
    assert.strictEqual(await sheet(page, "Filters").count(), 0);

    await press(page, "Add filter", "Status");
    const status = sheet(page, "Status");
    const save = status.getByRole("button", { name: "Add filter" });
    assert.isTrue(await save.isDisabled());
    await status.getByRole("radio", { name: "Done" }).tap();
    await save.tap();
    await sheet(page, "Filters")
      .getByRole("button", { name: "Status is Done", exact: true })
      .waitFor();
    await status.waitFor({ state: "hidden" });
    await sheet(page, "Add filter").waitFor({ state: "hidden" });

    await press(page, "Filters", "Add filter");
    await press(page, "Add filter", "Title");
    const title = sheet(page, "Title");
    await title.getByRole("textbox", { name: "Value" }).fill("roof");
    await title.getByRole("button", { name: "Add filter" }).tap();
    await sheet(page, "Filters")
      .getByRole("button", { name: "Title contains roof", exact: true })
      .waitFor();
    await title.waitFor({ state: "hidden" });
    await sheet(page, "Add filter").waitFor({ state: "hidden" });
    await isFocused(
      sheet(page, "Filters").getByRole("button", { name: "Add filter" }),
    );
    assert.strictEqual(await filtersOf(page), "[]");

    await press(page, "Filters", "Done");
    await valueAfter(page, 2);
    assert.strictEqual(
      await page.locator("#change").textContent(),
      "add 0 add 1",
    );
    await sheet(page, "Filters").waitFor({ state: "hidden" });
    await isFocused(field(page));
  }, 60_000);

  it("edits and removes a filter, and asks before it drops the changes", async () => {
    const page = await open("/?locked", PHONE);
    await field(page).tap();
    const filters = sheet(page, "Filters");
    await filters.getByText("Status is Open").waitFor();
    assert.strictEqual(
      await filters.getByRole("button", { name: /Status/u }).count(),
      0,
      "a read-only filter has no action",
    );
    await press(page, "Filters", "Add filter");
    await press(page, "Add filter", "Title");
    await sheet(page, "Title").getByRole("textbox").fill("a");
    await page.keyboard.press("Enter");
    await press(page, "Filters", "Title contains a");
    await sheet(page, "Title").getByRole("textbox").fill("ab");
    await sheet(page, "Title").getByRole("button", { name: "Apply" }).tap();
    await isFocused(
      filters.getByRole("button", { name: "Title contains ab", exact: true }),
    );

    await page.keyboard.press("Escape");
    const question = page.getByRole("alertdialog");
    await question.waitFor();
    await isFocused(question.getByRole("button", { name: "Keep editing" }));
    await page.keyboard.press("Enter");
    await question.waitFor({ state: "hidden" });

    await press(page, "Filters", "Remove Title filter");
    await isFocused(filters.getByRole("button", { name: "Add filter" }));
    await filters
      .getByRole("status")
      .filter({ hasText: "Removed Title contains ab" })
      .waitFor({ state: "attached" });
    await page.keyboard.press("Escape");
    await filters.waitFor({ state: "hidden" });
    assert.strictEqual(await page.locator("#change").textContent(), "");
    await isFocused(field(page));
  }, 60_000);

  it("clears all but the read-only filters, and drops a discarded draft", async () => {
    const page = await open("/?locked", PHONE);
    await field(page).tap();
    await press(page, "Filters", "Add filter");
    await press(page, "Add filter", "Urgent");
    const urgent = sheet(page, "Urgent");
    await urgent.getByRole("radio").first().tap();
    await urgent.getByRole("button", { name: "Add filter" }).tap();
    await sheet(page, "Add filter").waitFor({ state: "hidden" });
    await press(page, "Filters", "Done");
    await valueAfter(page, 2);

    await field(page).tap();
    await press(page, "Filters", "Clear all");
    const question = page.getByRole("alertdialog");
    await question.getByRole("button", { name: "Clear filters" }).tap();
    await question.waitFor({ state: "hidden" });
    await sheet(page, "Filters")
      .getByRole("button", { name: /^Remove/u })
      .waitFor({ state: "hidden" });
    await page.keyboard.press("Escape");
    await question.getByRole("button", { name: "Discard changes" }).tap();
    await sheet(page, "Filters").waitFor({ state: "hidden" });
    await valueAfter(page, 2);

    await field(page).tap();
    await press(page, "Filters", "Clear all");
    await question.getByRole("button", { name: "Clear filters" }).tap();
    await press(page, "Filters", "Done");
    await valueAfter(page, 1);
    await page.locator("#change", { hasText: "remove 1" }).waitFor();
  }, 60_000);

  it("finds a field by its name", async () => {
    const page = await open("/", PHONE);
    await field(page).tap();
    const fields = sheet(page, "Add filter");
    await fields.getByRole("textbox", { name: "Search filters" }).fill("sta");
    await fields
      .getByRole("button", { name: "Tags" })
      .waitFor({ state: "hidden" });
    await fields.getByRole("button", { name: "Starts" }).waitFor();
    await fields.getByRole("textbox").fill("zzz");
    await fields.getByText("No filters match your search").waitFor();
  }, 60_000);

  it("keeps one press on Add filter from reaching what is under it", async () => {
    const page = await open("/", PHONE);
    const pressTwice = async (gap: number) => {
      const button = sheet(page, "Title").getByRole("button", {
        name: "Add filter",
      });
      await button.tap({ trial: true });
      const box = await button.boundingBox();
      if (box === null) throw new Error("no button");
      const [x, y] = [box.x + box.width / 2, box.y + box.height / 2] as const;
      await page.touchscreen.tap(x, y);
      if (gap > 0) await page.waitForTimeout(gap);
      await page.touchscreen.tap(x, y);
      await sheet(page, "Title").waitFor({ state: "hidden" });
      await sheet(page, "Add filter").waitFor({ state: "hidden" });
      await page.waitForTimeout(300);
      assert.strictEqual(await page.getByRole("alertdialog").count(), 0);
      assert.isTrue(await sheet(page, "Filters").isVisible());
      assert.strictEqual(await page.locator("#change").textContent(), "");
    };
    await field(page).tap();
    await press(page, "Add filter", "Title");
    await sheet(page, "Title").getByRole("textbox").fill("a");
    await pressTwice(0);
    for (const gap of [0, 120, 200]) {
      await press(page, "Filters", "Add filter");
      await press(page, "Add filter", "Title");
      await sheet(page, "Title").getByRole("textbox").fill("b");
      await pressTwice(gap);
    }
    await press(page, "Filters", "Done");
    await valueAfter(page, 4);
  }, 60_000);

  it("names a relative range's days in the sheet that adds it", async () => {
    const page = await open("/", PHONE);
    await field(page).tap();
    await press(page, "Add filter", "Period");
    const period = sheet(page, "Period in");
    await period.getByRole("button", { name: "Last 7 days" }).tap();
    await sheet(page, "Filters")
      .getByRole("button", { name: /^Period in .*\d{4}/u })
      .waitFor();
  }, 60_000);

  it("hands focus to the other presentation when the screen's size swaps them", async () => {
    const narrow = { width: 390, height: 780 };
    const wide = { width: 1024, height: 780 };
    const page = await open("/", { ...PHONE, viewport: wide });
    await add(page, "Title");
    await isFocused(valueField(page));
    await page.keyboard.type("a");
    await page.keyboard.press("Enter");
    await tokenOf(page, "Title: contains a").click();
    await isFocused(valueField(page));
    await page.keyboard.type("bc");
    await page.setViewportSize(narrow);
    await isFocused(field(page));
    assert.strictEqual(await page.getByRole("dialog").count(), 0);
    await page.setViewportSize(wide);
    await isFocused(searchOf(page));

    await page.setViewportSize(narrow);
    await field(page).tap();
    await press(page, "Filters", "Title contains a");
    await sheet(page, "Title").getByRole("textbox").fill("z");
    await page.setViewportSize(wide);
    await sheet(page, "Title").getByRole("button", { name: "Apply" }).tap();
    await sheet(page, "Title").waitFor({ state: "hidden" });
    await press(page, "Filters", "Done");
    await tokenOf(page, "Title: contains z").waitFor();
    await isFocused(searchOf(page));
    assert.strictEqual(
      await page.locator("#change").textContent(),
      "add 0 edit 0",
    );

    await page.getByRole("button", { name: "Drop first" }).focus();
    await page.setViewportSize(narrow);
    await field(page).waitFor();
    await isFocused(page.getByRole("button", { name: "Drop first" }));
  }, 60_000);
});
