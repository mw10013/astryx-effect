import { assert, describe, it } from "@effect/vitest";
import type { Page } from "playwright";

import { clientPages, overlapTests } from "./browser.ts";

overlapTests();
const newPage = clientPages("table-filter-page");

const open = async (width = 1440) => {
  const page = await newPage({ viewport: { width, height: 900 } });
  page.setDefaultTimeout(5000);
  await page.goto("/", { timeout: 30_000 });
  await jobRows(page).first().waitFor({ timeout: 30_000 });
  await page.waitForTimeout(300);
  return page;
};

const jobRows = (page: Page) =>
  page.getByRole("row").filter({ hasText: /SJ-\d/u });

const jobId = async (page: Page, nth: number) =>
  /SJ-\d+/u.exec((await jobRows(page).nth(nth).textContent()) ?? "")?.[0] ?? "";

const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name, exact: true });

const results = async (page: Page) => {
  const text = await page
    .getByRole("status")
    .filter({ hasText: /result/u })
    .textContent();
  return Number(text?.split(" ")[0]);
};

const resultsSettle = async (
  page: Page,
  isRight: (count: number) => boolean,
  message: string,
) => {
  const deadline = Date.now() + 4000;
  while (!isRight(await results(page)) && Date.now() < deadline)
    await page.waitForTimeout(30);
  const count = await results(page);
  assert.isTrue(isRight(count), `${message}: ${String(count)}`);
  return count;
};

const focusIsOn = (page: Page, text: string) =>
  page.waitForFunction((expected) => {
    const { activeElement } = document;
    return (
      activeElement?.getAttribute("aria-label") === expected ||
      activeElement?.getAttribute("placeholder") === expected ||
      activeElement?.textContent === expected
    );
  }, text);

const focusIsIn = async (page: Page) => {
  assert.notStrictEqual(
    await page.evaluate(() => document.activeElement?.tagName),
    "BODY",
    "the focus is not lost",
  );
};

const rowsPass = (page: Page, count: number) =>
  page.waitForFunction(
    (least) =>
      [...document.querySelectorAll("tr")].filter((row) =>
        /SJ-\d/u.test(row.textContent),
      ).length > least,
    count,
  );

const headings = async (page: Page) =>
  (await page.getByRole("columnheader").allTextContents())
    .map(
      (text) =>
        /Job|Customer|Technician|Status|Priority|Scheduled|Quote|Equipment|Address/u.exec(
          text.replace(/^Select.*/u, ""),
        )?.[0],
    )
    .filter((text) => text !== undefined);

const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

const pickSection = (page: Page, name: string) =>
  page
    .getByRole("dialog", { name: "View options" })
    .getByRole("button", { name })
    .click();

describe("Filtered jobs", () => {
  it("combines filters, and clears them all from one button", async () => {
    const page = await open();
    const opened = await results(page);
    await page.getByRole("textbox", { name: "Search jobs" }).fill("ice");
    const searched = await resultsSettle(
      page,
      (count) => count < opened,
      "the search narrows",
    );
    await button(page, "Upcoming").click();
    await resultsSettle(
      page,
      (count) => count < searched,
      "a second filter narrows further",
    );
    assert.strictEqual(
      await button(page, "Upcoming").getAttribute("aria-pressed"),
      "true",
    );
    await button(page, "Clear all").click();
    await resultsSettle(page, (count) => count > opened, "every job is back");
    await focusIsOn(page, "Job name");
    assert.strictEqual(await button(page, "Clear all").count(), 0);
    await page.close();
  }, 60_000);

  it("filters by a quote range from the keyboard", async () => {
    const page = await open();
    const opened = await results(page);
    await page.getByRole("button", { name: /Quote filter/u }).click();
    const thumb = page.getByRole("slider").first();
    await thumb.focus();
    for (let step = 0; step < 10; step += 1)
      await page.keyboard.press("ArrowRight");
    await resultsSettle(page, (count) => count < opened, "cheap jobs go");
    await page.getByRole("button", { name: "Done" }).click();
    await page
      .getByRole("button", { name: /Quote filter.*Quote over \$1,000/u })
      .waitFor();
    await page.close();
  }, 60_000);

  it("keeps the filters in the advanced search", async () => {
    const page = await open();
    const opened = await results(page);
    await button(page, "Advanced search").click();
    await page.getByRole("combobox", { name: "Search jobs" }).click();
    await page.keyboard.type("priority is urgent");
    await page.getByRole("option", { name: "Priority is Urgent" }).click();
    await page
      .getByRole("button", { name: "Priority: is Urgent", exact: true })
      .first()
      .waitFor();
    await button(page, "Advanced search").click();
    await page
      .getByRole("combobox", { name: /Priority filter/u })
      .filter({ hasText: "Priority is Urgent" })
      .waitFor();
    await resultsSettle(
      page,
      (count) => count > 0 && count < opened,
      "both filters apply",
    );
    await page.close();
  }, 60_000);

  it("applies, creates, renames and deletes a saved view", async () => {
    const page = await open();
    await button(page, "Saved views").click();
    const chips = page.getByRole("group", { name: "Saved views" });
    await chips.getByRole("button", { name: "Luis's jobs" }).click();
    await page
      .getByRole("columnheader", { name: /Technician/u })
      .waitFor({ state: "detached" });
    await button(page, "Saved views").click();

    await button(page, "Create saved view").click();
    const create = page.getByRole("dialog", { name: "Create new saved view" });
    const name = create.getByRole("textbox", { name: "Name" });
    assert.isTrue(
      await create.getByRole("button", { name: "Create" }).isDisabled(),
    );
    await name.fill("Mine");
    await name.press("Enter");
    await create.waitFor({ state: "detached" });

    await button(page, "Saved views").click();
    assert.strictEqual(
      await chips
        .getByRole("button", { name: "Mine" })
        .getAttribute("aria-pressed"),
      "true",
    );
    await button(page, "Edit saved view").click();
    const edit = page.getByRole("dialog", { name: "Edit saved view" });
    await edit.getByRole("textbox", { name: "Name" }).fill("Ours");
    await edit.getByRole("button", { name: "Save" }).click();
    await chips.getByRole("button", { name: "Ours" }).waitFor();

    await button(page, "Edit saved view").click();
    await edit.getByRole("button", { name: "Delete" }).click();
    await chips
      .getByRole("button", { name: "Ours" })
      .waitFor({ state: "detached" });
    await focusIsOn(page, "Saved views");
    await page.close();
  }, 60_000);

  it("changes the columns, their order, the density and the groups", async () => {
    const page = await open();
    await button(page, "View options").click();
    await button(page, "Remove Customer").click();
    await focusIsOn(page, "Add Customer");
    assert.notInclude(await headings(page), "Customer");
    await page.keyboard.press("Enter");
    await focusIsOn(page, "Remove Customer");
    assert.strictEqual((await headings(page)).at(-1), "Customer");

    const handle = page.getByRole("button", { name: /Technician/u }).first();
    await handle.focus();
    await page.keyboard.press("Space");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Space");
    await page.waitForTimeout(400);
    assert.deepStrictEqual((await headings(page)).slice(0, 3), [
      "Job",
      "Status",
      "Technician",
    ]);

    const rowHeight = async () =>
      (await jobRows(page).first().boundingBox())?.height ?? 0;
    const balanced = await rowHeight();
    await pickSection(page, "Density");
    await page.getByRole("radio", { name: "Spacious" }).check();
    await page.waitForTimeout(100);
    assert.isAbove(await rowHeight(), balanced);

    await pickSection(page, "Grouping");
    await page.getByRole("radio", { name: "Status" }).check();
    await page
      .getByRole("button", { name: /group (?:Scheduled|Overdue|On hold)$/u })
      .first()
      .waitFor();
    await page.getByRole("radio", { name: "None" }).check();
    await page
      .getByRole("button", { name: /group/u })
      .first()
      .waitFor({ state: "detached" });
    await page.close();
  }, 60_000);

  it("keeps the first column in view while the others scroll", async () => {
    const page = await open(900);
    const heading = page.getByRole("columnheader", { name: /Job/u });
    const before = await heading.boundingBox();
    await page
      .getByRole("group", { name: "Service jobs" })
      .evaluate((region) => {
        region.scrollLeft = 200;
      });
    await page.waitForTimeout(100);
    const after = await heading.boundingBox();
    assert.strictEqual(after?.x, before?.x);
    await page.close();
  }, 60_000);

  it("loads more jobs as the page scrolls", async () => {
    const page = await open();
    const before = await jobRows(page).count();
    await jobRows(page).last().scrollIntoViewIfNeeded();
    await page.waitForFunction(
      (count) =>
        [...document.querySelectorAll("tr")].filter((row) =>
          /SJ-\d/u.test(row.textContent),
        ).length > count,
      before,
    );
    await page.close();
  }, 60_000);

  it("acts on the selected jobs", async () => {
    const page = await open();
    const first = await jobId(page, 0);
    await jobRows(page).first().getByRole("checkbox").click();
    await jobRows(page).nth(1).getByRole("checkbox").click();
    await page.getByText("2 jobs selected").waitFor();
    await button(page, "Reschedule").click();
    await page
      .getByText(new RegExp(`${first}, SJ-\\d+ would be rescheduled`, "u"))
      .waitFor();
    await button(page, "Unselect All").click();
    await page.getByText("2 jobs selected").waitFor({ state: "detached" });
    await focusIsOn(page, "Saved views");
    await page.close();
  }, 60_000);

  it("opens a job beside the table and gives the focus back", async () => {
    const page = await open();
    const id = await jobId(page, 1);
    const details = page.getByRole("complementary", { name: "Job details" });
    await jobRows(page).nth(1).focus();
    await page.keyboard.press("Enter");
    await details.getByText(new RegExp(id, "u")).waitFor();
    await button(page, "Close details").click();
    await details.waitFor({ state: "detached" });
    await page.waitForFunction(
      (expected) => document.activeElement?.textContent.includes(expected),
      id,
    );

    await jobRows(page).nth(1).getByText(id, { exact: true }).click();
    await details.waitFor();
    await page
      .getByRole("textbox", { name: "Search jobs" })
      .fill("no such job");
    await jobRows(page).first().waitFor({ state: "detached" });
    await button(page, "Close details").click();
    await focusIsOn(page, "Service jobs");
    await page.close();
  }, 60_000);

  it("folds the filters into a popover, which filters as the bar does", async () => {
    const page = await open(1000);
    const opened = await results(page);
    await page.getByRole("button", { name: /more filter/u }).click();
    const folded = page.getByRole("dialog", { name: /more filter/u });
    await folded.getByRole("combobox", { name: /Priority/u }).click();
    await page.getByRole("option", { name: "Urgent" }).click();
    await resultsSettle(page, (count) => count < opened, "only urgent jobs");
    assert.isTrue(await folded.isVisible(), "it stays open");
    await page.close();
  }, 60_000);

  it("uses sheets on a phone, with nothing past the edge", async () => {
    const page = await open(390);
    assert.strictEqual(await overflow(page), 0);
    const sheet = (name: string | RegExp) => page.getByRole("dialog", { name });

    await button(page, "View options").click();
    await sheet("View options").getByRole("tab", { name: "Grouping" }).click();
    await page.getByRole("radio", { name: "None" }).check();
    await page.keyboard.press("Escape");
    await sheet("View options").waitFor({ state: "hidden" });

    await page.getByRole("button", { name: /more filters/u }).click();
    await sheet(/more filters/u)
      .getByRole("button", { name: "Upcoming" })
      .click();
    await page.keyboard.press("Escape");
    await sheet(/more filters/u).waitFor({ state: "hidden" });

    const id = await jobId(page, 0);
    await jobRows(page).first().getByText(id, { exact: true }).click();
    await sheet("Job details").getByText(new RegExp(id, "u")).waitFor();
    await button(page, "Close details").click();
    await sheet("Job details").waitFor({ state: "hidden" });
    await page.waitForFunction(
      (expected) => document.activeElement?.textContent.includes(expected),
      id,
    );
    assert.strictEqual(await overflow(page), 0);
    await page.close();
  }, 60_000);

  it("keeps a filter in place while it is used, on a bar with no room to spare", async () => {
    // The width where the Quote filter folds away moves with the platform's
    // fonts.
    let width = 1200;
    const page = await open(width);
    const quote = page.getByRole("button", { name: /Quote filter/u });
    assert.strictEqual(await quote.count(), 0, "starts folded");
    while ((await quote.count()) === 0 && width < 1440) {
      width += 4;
      await page.setViewportSize({ width, height: 900 });
      await page.waitForTimeout(100);
    }
    await quote.click();
    const thumb = page.getByRole("slider").first();
    await thumb.focus();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await page.waitForTimeout(500);
    assert.isTrue(
      await thumb.evaluate((element) => element === document.activeElement),
      "the thumb keeps the focus",
    );
    await page.getByRole("button", { name: "Done" }).click();
    await page.getByRole("dialog").waitFor({ state: "detached" });
    await page.waitForTimeout(300);
    assert.isTrue(
      await page
        .getByRole("button", { name: /Quote filter.*over \$200/u })
        .isVisible(),
    );
    await focusIsIn(page);
    await page.close();
  }, 60_000);

  it("draws every filter again on a wide bar that went while its popover was open", async () => {
    const page = await open(1000);
    const more = button(page, /more filter/u);
    const checkbox = jobRows(page).first().getByRole("checkbox");
    const unselect = button(page, "Unselect All");
    await more.click();
    await page.getByRole("dialog", { name: /more filter/u }).waitFor();
    await checkbox.click();
    await unselect.click();
    await more.waitFor();
    await page.setViewportSize({ width: 1440, height: 900 });
    await more.waitFor({ state: "hidden" });
    await page.close();
  }, 60_000);

  it("keeps the focus when the last folded filter fits again", async () => {
    const page = await open(1240);
    const priority = page.getByRole("combobox", { name: /Priority filter/u });
    if (!(await priority.isVisible())) {
      await page.getByRole("button", { name: /more filter/u }).click();
    }
    await priority.last().focus();
    await page.keyboard.press("Enter");
    await page.getByRole("option", { name: "Urgent" }).waitFor();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(500);
    await focusIsIn(page);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(500);
    await focusIsIn(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.waitForTimeout(500);
    await focusIsIn(page);
    await page.close();
  }, 60_000);

  it("loads more after a search is typed and cleared", async () => {
    const page = await open();
    await jobRows(page).last().scrollIntoViewIfNeeded();
    const first = await jobRows(page).count();
    await rowsPass(page, first);
    const search = page.getByRole("textbox", { name: "Search jobs" });
    await search.fill("ice");
    await page.waitForTimeout(600);
    await search.fill("");
    await page.waitForTimeout(600);
    const reset = await jobRows(page).count();
    await jobRows(page).last().scrollIntoViewIfNeeded();
    await rowsPass(page, reset);
    await page.close();
  }, 60_000);

  it("keeps the focus on the search toggle, and off a search that is not drawn", async () => {
    const page = await open();
    await page.getByRole("textbox", { name: "Search jobs" }).fill("zzzz");
    await page.getByText("No jobs match these filters").waitFor();
    await button(page, "Advanced search").first().focus();
    await page.keyboard.press("Enter");
    await page.getByRole("combobox", { name: "Search jobs" }).waitFor();
    await focusIsOn(page, "Advanced search");
    await page
      .getByRole("main")
      .getByRole("button", { name: "Clear all" })
      .click();
    await focusIsOn(page, "Service jobs");
    await button(page, "Advanced search").focus();
    await page.keyboard.press("Enter");
    await page.getByRole("textbox", { name: "Search jobs" }).waitFor();
    await focusIsOn(page, "Advanced search");
    await page.close();
  }, 60_000);

  it("keeps what is open when the window crosses to a phone and back", async () => {
    const page = await open();
    const options = page.getByRole("dialog", { name: "View options" });
    const isInside = () =>
      options.evaluate((element) => element.contains(document.activeElement));
    await button(page, "View options").click();
    await options.waitFor();
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.waitForTimeout(700);
      assert.isTrue(await options.isVisible(), String(width));
      assert.isTrue(await isInside(), `the focus at ${String(width)}`);
    }
    await page.keyboard.press("Escape");
    await options.waitFor({ state: "detached" });

    const id = await jobId(page, 1);
    await jobRows(page).nth(1).focus();
    await page.keyboard.press("Enter");
    await page.setViewportSize({ width: 390, height: 900 });
    await page.getByRole("dialog", { name: "Job details" }).waitFor();
    await page.setViewportSize({ width: 1440, height: 900 });
    const details = page.getByRole("complementary", { name: "Job details" });
    await details.waitFor();
    await page.waitForTimeout(700);
    await focusIsIn(page);
    assert.isTrue(await details.getByText(new RegExp(id, "u")).isVisible());
    await page.close();
  }, 60_000);

  it("moves to another visit's details, and names a view on a phone", async () => {
    const page = await open();
    await jobRows(page).first().focus();
    await page.keyboard.press("Enter");
    const details = page.getByRole("complementary", { name: "Job details" });
    const visit = details.getByRole("button", { name: /2026/u }).first();
    await visit.focus();
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => document.activeElement?.tagName === "H2");
    await page.setViewportSize({ width: 390, height: 900 });
    await button(page, "Close details").click();
    await page
      .getByRole("dialog", { name: "Job details" })
      .waitFor({ state: "hidden" });
    await button(page, "Create saved view").click();
    const form = page.getByRole("dialog", { name: "Create new saved view" });
    await form.waitFor();
    await page.waitForTimeout(500);
    await page.keyboard.type("Mine");
    assert.strictEqual(
      await form.getByRole("textbox", { name: "Name" }).inputValue(),
      "Mine",
    );
    await page.close();
  }, 60_000);

  it("sorts by the heading pressed", async () => {
    const page = await open();
    await page
      .getByRole("columnheader", { name: /Quote/u })
      .getByRole("button")
      .first()
      .click();
    await page.waitForFunction(
      () =>
        [...document.querySelectorAll("th")]
          .find((heading) => heading.textContent.includes("Quote"))
          ?.getAttribute("aria-sort") === "ascending",
    );
    await page.close();
  }, 60_000);
});
