import { assert, describe, it } from "@effect/vitest";
import { type Page, webkit } from "playwright";

import { clientPages } from "./browser.ts";

const newPage = clientPages("table-features");
const newWebKitPage = clientPages("table-features", webkit);

const open = async (query: string, pages = newPage) => {
  const page = await pages({ viewport: { width: 700, height: 700 } });
  await page.goto(`/?${query}`);
  await page.getByRole("button", { name: "After" }).waitFor();
  await page.waitForTimeout(200);
  return page;
};

const settles = async (
  read: () => Promise<unknown>,
  expected: unknown,
  message: string,
) => {
  const deadline = Date.now() + 3000;
  let actual = await read();
  while (
    JSON.stringify(actual) !== JSON.stringify(expected) &&
    Date.now() < deadline
  ) {
    await new Promise((resolve) => {
      setTimeout(resolve, 20);
    });
    actual = await read();
  }
  assert.deepStrictEqual(actual, expected, message);
};

const stateSettles = (page: Page, field: string, expected: unknown) =>
  settles(
    async () =>
      (
        JSON.parse(
          (await page.locator("output").textContent()) ?? "",
        ) as Record<string, unknown>
      )[field],
    expected,
    field,
  );

const headingWidths = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll("thead th")].map((heading) =>
      Math.round(heading.getBoundingClientRect().width),
    ),
  );

const drag = async (page: Page, name: string, by: number) => {
  const box = await page.getByRole("separator", { name }).boundingBox();
  assert.isNotNull(box);
  const x = box.x + box.width / 2;
  const y = box.y + 10;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + by / 2, y);
  await page.mouse.move(x + by, y);
};

describe("Table column resize", () => {
  it("shows a drag live, commits it once, and never sorts", async () => {
    const page = await open("resize&sort&sticky");
    const before = await headingWidths(page);
    await drag(page, "Resize column Name", 60);
    assert.strictEqual(
      (await headingWidths(page))[0],
      (before[0] ?? 0) + 60,
      "the column follows the pointer",
    );
    await stateSettles(page, "widths", {});
    await page.mouse.up();
    await settles(
      async () => (await headingWidths(page))[0],
      (before[0] ?? 0) + 60,
      "the column keeps the width",
    );
    await stateSettles(page, "sort", []);
    await page.close();
  }, 60_000);

  it("Escape gives a dragged column its width back", async () => {
    const page = await open("resize");
    const before = await headingWidths(page);
    await drag(page, "Resize column Name", 60);
    await page.keyboard.press("Escape");
    await page.mouse.up();
    await settles(() => headingWidths(page), before, "the widths");
    await stateSettles(page, "widths", {});
    await page.close();
  }, 60_000);

  it("resizes from the keyboard between its limits", async () => {
    const page = await open("resize&max");
    const handle = page.getByRole("separator", { name: "Resize column Name" });
    await handle.focus();
    const start = Number(await handle.getAttribute("aria-valuenow"));
    const valueSettles = (expected: string) =>
      settles(
        () => handle.getAttribute("aria-valuenow"),
        expected,
        "aria-valuenow",
      );
    await page.keyboard.press("ArrowRight");
    await valueSettles(String(start + 10));
    await page.keyboard.press("Shift+ArrowLeft");
    await valueSettles(String(start - 40));
    await page.keyboard.press("Home");
    await valueSettles("80");
    await page.keyboard.press("End");
    await valueSettles("300");
    assert.strictEqual(await handle.getAttribute("aria-valuemin"), "80");
    assert.strictEqual(await handle.getAttribute("aria-valuemax"), "300");
    await page.close();
  }, 60_000);

  it("mirrors a drag and the arrows in a right-to-left page", async () => {
    const page = await open("resize&rtl");
    const [before = 0] = await headingWidths(page);
    await drag(page, "Resize column Name", -40);
    await page.mouse.up();
    await settles(
      async () => (await headingWidths(page))[0],
      before + 40,
      "a drag to the left widens",
    );
    await page.getByRole("separator", { name: "Resize column Name" }).focus();
    await page.keyboard.press("ArrowLeft");
    await settles(
      async () => (await headingWidths(page))[0],
      before + 50,
      "Left widens",
    );
    await page.close();
  }, 60_000);

  it("trades width between columns that share the free space", async () => {
    const page = await open("resize&shares");
    const before = await headingWidths(page);
    await drag(page, "Resize column Name", 40);
    await page.mouse.up();
    await settles(
      () => headingWidths(page),
      [(before[0] ?? 0) + 40, (before[1] ?? 0) - 40, before[2]],
      "the next column gives the difference",
    );
    await page.close();
  }, 60_000);
});

describe("Table columns", () => {
  it("shows the chosen columns in the chosen order", async () => {
    const page = await open("settings");
    await page.getByRole("button", { name: "Choose columns" }).click();
    await settles(
      () => page.getByRole("columnheader").allTextContents(),
      ["Month 1", "Name of the task, which is long"],
      "the headings",
    );
    await page.close();
  }, 60_000);

  it("mounts the columns in view and keeps the focused one", async () => {
    const page = await open("colwindow&months=60&sticky&controls");
    const headings = () => page.locator("thead th[data-column-key]").count();
    assert.isBelow(await headings(), 15);
    const table = page.getByRole("table", { name: "Tasks" });
    assert.strictEqual(await table.getAttribute("aria-colcount"), "61");
    await page.getByRole("button", { name: "0-1", exact: true }).focus();
    await page.locator(".astryx-table-scroll-wrapper").evaluate((region) => {
      region.scrollTo(4200, 0);
    });
    await page.getByRole("button", { name: "0-31", exact: true }).waitFor();
    assert.isBelow(await headings(), 16);
    assert.strictEqual(
      await page.evaluate(() => document.activeElement?.textContent),
      "0-1",
    );
    assert.strictEqual(
      await page
        .getByRole("columnheader", { name: "Month 31" })
        .getAttribute("aria-colindex"),
      "33",
    );
    const aligned = await page.evaluate(() => {
      const left = (selector: string) =>
        Math.round(
          document.querySelector(selector)?.getBoundingClientRect().left ?? -1,
        );
      return (
        left('th[data-column-key="m31"]') === left('td[data-column-key="m31"]')
      );
    });
    assert.isTrue(aligned, "a column's cells stay under its heading");
    await page.close();
  }, 60_000);

  it("shows the whole text of a cut cell under a resting pointer", async () => {
    const page = await open("cut");
    await page.locator("tbody td").first().hover();
    const tip = page.locator("[popover]:popover-open");
    await tip.waitFor();
    assert.strictEqual(
      await tip.textContent(),
      "Task 0 with a name too long for its column",
    );
    await page.keyboard.press("Escape");
    await tip.waitFor({ state: "detached" });
    await page.close();
  }, 60_000);
});

const scrollToEnd = (page: Page) =>
  page.evaluate(() => {
    const region = document.querySelector(".astryx-table-scroll-wrapper");
    region?.scrollTo(0, region.scrollHeight);
    region?.lastElementChild?.scrollIntoView({ block: "end" });
  });

describe("Table pages", () => {
  it("numbers rows across pages", async () => {
    const page = await open("pages&count=10");
    await page.getByRole("button", { name: "Go to next page" }).click();
    await stateSettles(page, "page", 2);
    await page.getByText("Task 4 with", { exact: false }).waitFor();
    const row = page.locator("tbody tr").first();
    assert.strictEqual(await row.locator("td").first().textContent(), "5");
    assert.strictEqual(await row.getAttribute("aria-rowindex"), "6");
    assert.strictEqual(
      await page.getByRole("table").getAttribute("aria-rowcount"),
      "11",
    );
    await page.close();
  }, 60_000);

  it("announces a page once with controls above and below", async () => {
    const page = await open("pages&both&count=10");
    await page
      .getByRole("navigation", { name: "Table pagination (top)" })
      .getByRole("button", { name: "Go to next page" })
      .click();
    await stateSettles(page, "page", 2);
    const said = (
      await page.locator("[aria-live=polite]").allTextContents()
    ).filter((text) => text.startsWith("Page "));
    assert.deepStrictEqual(said, ["Page 2 of 3"]);
    await page.close();
  }, 60_000);

  it("keeps the page sizes when one page holds every row", async () => {
    const page = await open("pages&sizes&count=3");
    await page.getByRole("combobox", { name: "Items per page" }).waitFor();
    await page.close();
  }, 60_000);

  for (const windowed of ["", "&windowed"]) {
    it(`loads more as the end comes into view${windowed === "" ? "" : ", windowed"}`, async () => {
      const page = await open(`infinite&count=20${windowed}`);
      await stateSettles(page, "loads", 0);
      await scrollToEnd(page);
      await stateSettles(page, "loads", 1);
      await scrollToEnd(page);
      await stateSettles(page, "loads", 2);
      await page
        .getByRole("button", { name: "Load more" })
        .waitFor({ state: "detached" });
      await page.close();
    }, 60_000);
  }

  it("asks once for a load that adds nothing, then leaves it to the button", async () => {
    const page = await open("infinite&stuck&count=3");
    await stateSettles(page, "loads", 1);
    await page.waitForTimeout(200);
    await stateSettles(page, "loads", 1);
    await page.getByRole("button", { name: "Load more" }).click();
    await stateSettles(page, "loads", 2);
    await page.close();
  }, 60_000);

  it("leaves a failed load to the button that started it", async () => {
    const page = await open("infinite&fails&count=3");
    const finish = page.getByRole("button", { name: "Finish load" });
    await stateSettles(page, "loads", 1);
    await finish.click();
    await page.getByRole("button", { name: "Load more" }).click();
    await stateSettles(page, "loads", 2);
    await finish.click();
    await page.waitForTimeout(200);
    await stateSettles(page, "loads", 2);
    await page.close();
  }, 60_000);

  it("loads more again after the rows go back to the first ones", async () => {
    const page = await open("infinite&count=20");
    await scrollToEnd(page);
    await stateSettles(page, "loads", 1);
    await page.getByRole("button", { name: "Start over" }).click();
    await stateSettles(page, "loads", 0);
    await scrollToEnd(page);
    await stateSettles(page, "loads", 1);
    await page.close();
  }, 60_000);

  // WebKit sends no `focusout` for an element that is removed.
  it.each([
    ["Chromium", newPage],
    ["WebKit", newWebKitPage],
  ] as const)(
    "keeps the focus in the table when Load more goes away in %s",
    async (_, pages) => {
      const page = await open("infinite&count=30", pages);
      const more = page.getByRole("button", { name: "Load more" });
      await more.focus();
      await scrollToEnd(page);
      await stateSettles(page, "loads", 1);
      await scrollToEnd(page);
      await more.waitFor({ state: "detached" });
      await settles(
        () =>
          page.evaluate(() =>
            document.activeElement?.matches("[data-table-viewport]"),
          ),
        true,
        "the scroll region has the focus",
      );
      await page.close();
    },
    60_000,
  );
});

const focusedRowSettles = (page: Page, expected: string) =>
  settles(
    () =>
      page.evaluate(
        () =>
          document.activeElement?.closest<HTMLElement>("tr")?.dataset.tableRow,
      ),
    expected,
    "the focused row",
  );

describe("Table context menus", () => {
  it("opens a heading's own actions after its sort", async () => {
    const page = await open("menus&sort");
    await page
      .getByRole("columnheader", { name: "Month 0" })
      .click({ button: "right" });
    await settles(
      () => page.getByRole("menuitem").allTextContents(),
      ["Sort ascending", "Sort descending", "Hide column"],
      "the actions",
    );
    await page.getByRole("menuitem", { name: "Sort descending" }).click();
    await stateSettles(page, "sort", [
      { sortKey: "m0", direction: "descending" },
    ]);
    await page.close();
  }, 60_000);

  it("opens the pressed row's actions, one row after another", async () => {
    const page = await open("menus&panels");
    await page.getByText("1-0", { exact: true }).click({ button: "right" });
    await settles(
      () => page.getByRole("menuitem").allTextContents(),
      ["Archive t1", "Delete", "Expand row"],
      "the row's actions",
    );
    await page.getByRole("menuitem", { name: "Archive t1" }).click();
    await stateSettles(page, "did", ["archive t1"]);
    await page.getByRole("menu").waitFor({ state: "hidden" });
    await page.getByText("3-0", { exact: true }).click({ button: "right" });
    await page.getByRole("menuitem", { name: "Expand row" }).click();
    await stateSettles(page, "panels", ["t3"]);
    await page.close();
  }, 60_000);

  it("leaves the browser's menu on a row without actions", async () => {
    const page = await open("menus");
    const isCancelled = (text: string) =>
      page.getByText(text, { exact: true }).evaluate((cell) => {
        const event = new PointerEvent("contextmenu", {
          bubbles: true,
          cancelable: true,
          pointerType: "mouse",
          clientX: 200,
          clientY: 100,
        });
        cell.dispatchEvent(event);
        return event.defaultPrevented;
      });
    assert.isFalse(await isCancelled("2-0"));
    await page.waitForTimeout(100);
    assert.strictEqual(await page.getByRole("menu").count(), 0);
    assert.isTrue(await isCancelled("1-0"));
    await page.getByRole("menuitem", { name: "Archive t1" }).waitFor();
    await page.close();
  }, 60_000);

  it("closes when its row goes away, and stays closed", async () => {
    const page = await open("menus");
    await page.getByText("1-0", { exact: true }).click({ button: "right" });
    await page.getByRole("menuitem", { name: "Archive t1" }).waitFor();
    await page
      .getByRole("button", { name: "Drop t1", includeHidden: true })
      .dispatchEvent("click");
    await page.getByRole("menu").waitFor({ state: "detached" });
    await page.getByText("3-0", { exact: true }).click();
    await page.waitForTimeout(200);
    assert.strictEqual(await page.getByRole("menu").count(), 0);
    await page.close();
  }, 60_000);

  it("opens by key against the focused row and gives the focus back", async () => {
    const page = await open("menus&grid");
    await page.locator("tbody tr[tabindex='0']").focus();
    await page.keyboard.press("ArrowDown");
    await focusedRowSettles(page, "item:t1");
    await page.keyboard.press("Shift+F10");
    const first = page.getByRole("menuitem", { name: "Archive t1" });
    await first.waitFor();
    await settles(
      () => first.evaluate((item) => item === document.activeElement),
      true,
      "the first action has the focus",
    );
    await settles(
      () =>
        page.evaluate(() => {
          const row = document.querySelector('[data-table-row="item:t1"]');
          const menu = document.querySelector('[role="menu"][data-open]');
          const gap =
            (menu?.getBoundingClientRect().top ?? 0) -
            (row?.getBoundingClientRect().bottom ?? 0);
          return Math.abs(gap) < 12;
        }),
      true,
      "the menu opens under the row",
    );
    await page.keyboard.press("Escape");
    await focusedRowSettles(page, "item:t1");
    await page.close();
  }, 60_000);
});

describe("Table animated panels", () => {
  it("grows a panel, then takes its row away once closed", async () => {
    const page = await open("panels&animated");
    const toggle = page.getByRole("button", { name: "Expand row" }).first();
    await toggle.click();
    const details = page.getByText("Details of t0");
    await details.waitFor();
    await settles(
      () =>
        page
          .locator("[data-expansion-panel]")
          .evaluate((row) => row.getBoundingClientRect().height >= 80),
      true,
      "the panel is open",
    );
    await page.getByRole("button", { name: "Collapse row" }).click();
    await details.waitFor({ state: "detached" });
    assert.strictEqual(await page.locator("[data-expansion-panel]").count(), 0);
    await page.close();
  }, 60_000);

  it("moves the focus to the next row when the focused one goes", async () => {
    const page = await open("panels&animated&grid&controls&drops");
    const press = page.getByRole("button", { name: "2-0", exact: true });
    await press.focus();
    await page.keyboard.press("Enter");
    await focusedRowSettles(page, "item:t3");
    await page.close();
  }, 60_000);

  it("moves the focus past closed panels when a row goes as it takes the focus", async () => {
    const page = await open("panels&animated&grid&controls&drops");
    await page
      .getByRole("button", { name: "2-0", exact: true })
      .evaluate((press: HTMLElement) => {
        press.focus();
        press.click();
      });
    await focusedRowSettles(page, "item:t3");
    await page.close();
  }, 60_000);

  it("draws no divider under the last row", async () => {
    const page = await open("panels&animated");
    const width = await page
      .locator('[data-table-row="item:t5"] td')
      .first()
      .evaluate((cell) => getComputedStyle(cell).borderBottomWidth);
    assert.strictEqual(width, "0px");
    await page.close();
  }, 60_000);
});
