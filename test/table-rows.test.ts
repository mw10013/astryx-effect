import { assert, describe, it } from "@effect/vitest";
import type { Page } from "playwright";

import { clientPages } from "./browser.ts";

const newPage = clientPages("table-rows");

const open = async (query: string) => {
  const page = await newPage({ viewport: { width: 700, height: 700 } });
  await page.goto(`/?${query}`);
  await page.getByRole("button", { name: "After" }).waitFor();
  await page.waitForTimeout(150);
  return page;
};

const state = async (page: Page) =>
  JSON.parse((await page.locator("output").textContent()) ?? "") as Readonly<
    Record<string, unknown>
  >;

/** What has the focus: a row by its key, or a control by its name. */
const focused = (page: Page) =>
  page.evaluate(() => {
    const active = document.activeElement;
    return (
      active?.closest<HTMLElement>("tr:focus")?.dataset.tableRow ??
      `${active?.tagName ?? ""} ${active?.getAttribute("aria-label") ?? active?.textContent ?? ""}`.trim()
    );
  });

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

const focusSettles = (page: Page, expected: string) =>
  settles(() => focused(page), expected, "the focused row or control");

const stateSettles = (page: Page, field: string, expected: unknown) =>
  settles(async () => (await state(page))[field], expected, field);

const press = async (page: Page, key: string, expected: string) => {
  await page.keyboard.press(key);
  await focusSettles(page, expected);
};

const isFocusInView = (page: Page) =>
  page.evaluate(() => {
    const row = document.activeElement?.getBoundingClientRect();
    const box = document
      .querySelector(".astryx-table-scroll-wrapper")
      ?.getBoundingClientRect();
    return (
      row !== undefined &&
      box !== undefined &&
      row.top >= box.top - 1 &&
      row.bottom <= box.bottom + 1
    );
  });

describe("Table rows", () => {
  it("groups, trees, panels, selection and marks combine in one native table", async () => {
    const page = await open("groups&tree&panels&selection&index&status&sticky");
    await page
      .getByRole("button", { name: "Expand Task 0", exact: true })
      .first()
      .waitFor();
    assert.strictEqual(
      await page.getByRole("table", { name: "Tasks" }).count(),
      1,
    );

    // The expansion column comes before the tree's, so its button is first.
    await page.getByRole("button", { name: "Expand Task 0" }).first().click();
    await page.getByText("Details of Task 0").waitFor();
    const spans = await page.evaluate(() =>
      [...document.querySelectorAll("[data-expansion-panel] > td")].map(
        (cell) => cell.getAttribute("colspan"),
      ),
    );
    assert.deepStrictEqual(spans, ["7"], "a panel spans every column");

    await page.getByRole("button", { name: "Expand Task 0" }).click();
    await page.getByText("Task 0a", { exact: true }).waitFor();

    await page.getByRole("checkbox", { name: "Select all rows" }).click();
    // Items in closed branches too, but not the disabled one.
    await settles(
      async () => ((await state(page)).selected as readonly string[]).length,
      9 + 6 - 1,
      "how many select-all picks",
    );

    await page.getByRole("button", { name: "Collapse group Web" }).click();
    await page
      .getByText("Task 0a", { exact: true })
      .waitFor({ state: "detached" });
    assert.isTrue(
      await page.getByRole("checkbox", { name: "Select all rows" }).isChecked(),
    );
    await page.close();
  }, 60_000);

  it("a click on a group's heading row toggles it once", async () => {
    const page = await open("groups");
    await page.getByRole("row", { name: "Api" }).click();
    await stateSettles(page, "collapsed", ["Api"]);
    await page.getByRole("button", { name: "Expand group Api" }).click();
    await stateSettles(page, "collapsed", []);
    await page.close();
  }, 60_000);

  it("expands and collapses every branch from the heading", async () => {
    const page = await open("tree");
    await page.getByRole("button", { name: "Expand all rows" }).click();
    await stateSettles(page, "branches", ["t0", "t3", "t6"]);
    await page.getByRole("button", { name: "Collapse all rows" }).click();
    await stateSettles(page, "branches", []);
    await page.close();
  }, 60_000);

  for (const windowed of ["", "&windowed"]) {
    it(`a treegrid${windowed === "" ? "" : ", windowed,"} moves by row, opens and closes with the arrows`, async () => {
      const page = await open(
        `grid&groups&tree&panels&selection&sticky${windowed}`,
      );
      await page.getByRole("treegrid", { name: "Tasks" }).waitFor();
      await page.getByRole("button", { name: "Before" }).focus();
      await page.keyboard.press("Tab");
      await page.keyboard.press("Tab");
      await page.keyboard.press("Tab");
      // Past the region's own stop and the header's controls.
      await page.locator("tbody tr[tabindex='0']").focus();
      await focusSettles(page, "group:Web");

      await press(page, "ArrowDown", "item:t0");
      const place = await page.evaluate(() => {
        const row = document.activeElement;
        return ["level", "posinset", "setsize", "expanded", "selected"].map(
          (name) => row?.getAttribute(`aria-${name}`),
        );
      });
      assert.deepStrictEqual(place, ["2", "1", "3", "false", "false"]);

      await page.keyboard.press("ArrowRight");
      await page.getByText("Task 0a", { exact: true }).waitFor();
      await focusSettles(page, "item:t0");
      await press(page, "ArrowDown", "item:t0a");
      await press(page, "ArrowLeft", "item:t0");
      await press(page, "ArrowLeft", "item:t0");
      await page
        .getByText("Task 0a", { exact: true })
        .waitFor({ state: "detached" });
      await press(page, "ArrowLeft", "group:Web");

      await press(page, "End", "item:t8");
      assert.isTrue(await isFocusInView(page));
      await press(page, "Home", "group:Web");

      await press(page, "ArrowDown", "item:t0");
      await page.keyboard.press("Space");
      await stateSettles(page, "selected", ["t0"]);
      await page.close();
    }, 60_000);
  }

  it("a panel is a row of the grid, and Right enters its controls", async () => {
    const page = await open("grid&panels");
    await page.getByRole("grid", { name: "Tasks" }).waitFor();
    await page.getByRole("button", { name: "Expand Task 0" }).click();
    await page.getByText("Details of Task 0").waitFor();
    await press(page, "Escape", "item:t0");
    await press(page, "ArrowDown", "panel:t0");
    await press(page, "ArrowRight", "BUTTON Inside t0");
    await press(page, "ArrowDown", "item:t1");
    await page.close();
  }, 60_000);

  it("keeps the rows to one tab stop, whatever their cells hold", async () => {
    const page = await open("grid&controls&selection");
    const stops = await page.evaluate(
      () =>
        [
          ...document.querySelectorAll<HTMLElement>(
            "tbody tr, tbody input, tbody button",
          ),
        ].filter((element) => element.tabIndex === 0).length,
    );
    assert.strictEqual(stops, 1);

    await page.locator("tbody tr[tabindex='0']").focus();
    await press(page, "ArrowRight", "BUTTON");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.type("ab");
    await page.keyboard.press("ArrowLeft");
    assert.strictEqual(
      await page.evaluate(
        () => (document.activeElement as HTMLInputElement).selectionStart,
      ),
      1,
      "a text field keeps its own arrows",
    );
    await press(page, "Tab", "BUTTON Remove t0");
    await press(page, "Escape", "item:t0");
    await page.keyboard.press("Tab");
    await focusSettles(page, "BUTTON After");
    await page.close();
  }, 60_000);

  it("leaves a layer opened from a cell its own keys and tab stops", async () => {
    const page = await open("grid&controls");
    await page.getByRole("button", { name: "More" }).click();
    const inLayer = page.getByRole("button", { name: "In layer" });
    await inLayer.focus();
    assert.strictEqual(await inLayer.getAttribute("tabindex"), null);
    await page.keyboard.press("ArrowDown");
    await focusSettles(page, "BUTTON In layer");
    await page.close();
  }, 60_000);

  it("gives a removed row's focus to the row now in its place", async () => {
    const page = await open("grid&controls");
    await page.getByRole("button", { name: "Remove t2" }).click();
    await page.getByText("Task 2").waitFor({ state: "detached" });
    await focusSettles(page, "item:t3");
    await page.close();
  }, 60_000);

  it("presses a row by click or Enter, not through its controls", async () => {
    const page = await open("press&selection&controls");
    await page.getByRole("grid").waitFor();
    await page.getByText("Owner 3").click();
    await stateSettles(page, "current", "t3");
    assert.strictEqual(
      await page.locator("tr[aria-current='true']").count(),
      1,
    );
    await page.getByRole("checkbox", { name: "Select Task 4" }).click();
    await stateSettles(page, "presses", 1);
    await press(page, "Escape", "item:t4");
    await page.keyboard.press("Enter");
    await stateSettles(page, "current", "t4");
    await page.close();
  }, 60_000);

  it("mirrors Left and Right in a right-to-left page", async () => {
    const page = await open("grid&tree&rtl");
    await page.locator("tbody tr[tabindex='0']").focus();
    await page.keyboard.press("ArrowLeft");
    await page.getByText("Task 0a", { exact: true }).waitFor();
    await page.keyboard.press("ArrowRight");
    await page
      .getByText("Task 0a", { exact: true })
      .waitFor({ state: "detached" });
    await page.close();
  }, 60_000);

  it("windows thousands of rows of any kind and lands every jump", async () => {
    const page = await open(
      "grid&groups&tree&panels&selection&sticky&windowed&count=3000",
    );
    const mounted = () => page.locator("tbody tr").count();
    assert.isBelow(await mounted(), 40);
    await page.locator("tbody tr[tabindex='0']").focus();
    await press(page, "End", "item:t2999");
    assert.isTrue(await isFocusInView(page));
    assert.isBelow(await mounted(), 40);
    assert.deepStrictEqual(
      await page.evaluate(() => [
        document.querySelector("table")?.getAttribute("aria-rowcount"),
        document.activeElement?.getAttribute("aria-rowindex"),
        document.activeElement?.getAttribute("aria-posinset"),
      ]),
      ["3004", "3004", "1000"],
    );
    await press(page, "ArrowLeft", "group:Ops");
    assert.isTrue(await isFocusInView(page));
    await press(page, "ArrowLeft", "group:Ops");
    await press(page, "Home", "group:Web");
    await settles(
      () =>
        page
          .locator(".astryx-table-scroll-wrapper")
          .evaluate((region) => region.scrollTop),
      0,
      "Home shows the header again",
    );
    for (let index = 0; index < 40; index++)
      await page.keyboard.press("ArrowDown");
    await focusSettles(page, "item:t117");
    assert.isTrue(await isFocusInView(page));
    await page.close();
  }, 60_000);

  it("drops a pending jump when the user scrolls away", async () => {
    const page = await open("grid&windowed&count=3000");
    await page.locator("tbody tr[tabindex='0']").focus();
    await page.keyboard.press("End");
    await page.mouse.move(300, 200);
    await page.mouse.wheel(0, -4000);
    await page.waitForTimeout(300);
    const cell = page.locator("tbody tr td").filter({ hasText: /^Task \d+$/u });
    const target = cell.nth(8);
    const name = (await target.textContent()) ?? "";
    await target.click();
    await focusSettles(page, name.replace("Task ", "item:t"));
    await press(
      page,
      "ArrowDown",
      `item:t${String(Number(name.replace("Task ", "")) + 1)}`,
    );
    await page.close();
  }, 60_000);

  it("pins columns at both edges while the rest scroll", async () => {
    const page = await open("sticky&selection&groups&windowed&count=200");
    const region = page.locator(".astryx-table-scroll-wrapper");
    const edges = () =>
      page.evaluate(() => {
        const box = document
          .querySelector(".astryx-table-scroll-wrapper")
          ?.getBoundingClientRect();
        const cells = [
          ...document.querySelectorAll("tbody tr:has(td:nth-child(4)) td"),
        ]
          .slice(0, 4)
          .map((cell) => cell.getBoundingClientRect());
        return [
          (cells[0]?.left ?? 0) - (box?.left ?? 0),
          (cells[1]?.left ?? 0) - (box?.left ?? 0),
          (box?.right ?? 0) - (cells[3]?.right ?? 0),
        ].map(Math.round);
      });
    const before = await edges();
    assert.deepStrictEqual(before.slice(0, 2), [0, 36]);
    assert.isTrue(await region.evaluate((node) => node.tabIndex === 0));
    assert.isNotNull(await region.getAttribute("data-scrolled-from-end"));
    await region.evaluate((node) => {
      node.scrollLeft = 80;
    });
    await page.waitForTimeout(150);
    assert.deepStrictEqual(await edges(), before);
    assert.isNotNull(await region.getAttribute("data-scrolled-from-start"));
    await page.close();
  }, 60_000);

  it("stripes by row, not by what is mounted or open", async () => {
    const page = await open("striped&panels");
    await page.getByRole("button", { name: "Expand Task 0" }).click();
    await page.getByText("Details of Task 0").waitFor();
    const washed = await page.evaluate(() =>
      [...document.querySelectorAll("tbody tr")]
        .filter(
          (row) => getComputedStyle(row).backgroundColor !== "rgba(0, 0, 0, 0)",
        )
        .map((row) => row.querySelector("td:nth-child(2)")?.textContent),
    );
    assert.deepStrictEqual(washed, ["Task 1", "Task 3", "Task 5", "Task 7"]);
    await page.close();
  }, 60_000);

  it("keeps a tab stop on the rows once the first ones scroll away", async () => {
    const page = await open("grid&windowed&selection&count=500");
    assert.strictEqual(
      await page.getByRole("grid").getAttribute("aria-multiselectable"),
      "true",
    );
    await page.locator(".astryx-table-scroll-wrapper").evaluate((region) => {
      region.scrollTo(0, 5000);
    });
    await page.getByText("Task 135", { exact: true }).waitFor();
    await settles(
      () => page.locator("tbody tr[tabindex='0']").count(),
      1,
      "the rows' tab stops",
    );
    await page.locator("tbody tr[tabindex='0']").focus();
    assert.isTrue(await isFocusInView(page));
    await page.close();
  }, 60_000);

  it("follows a focus moved without a key after a move that went nowhere", async () => {
    const page = await open("grid");
    await page.locator("tbody tr").last().focus();
    await press(page, "ArrowDown", "item:t8");
    await page.locator("tbody tr").nth(2).focus();
    await press(page, "ArrowDown", "item:t3");
    await page.close();
  }, 60_000);

  it("leaves radio buttons their arrows", async () => {
    const page = await open("grid&radios");
    await page.locator("tbody tr[tabindex='0']").focus();
    await press(page, "ArrowRight", "INPUT s t0");
    await press(page, "ArrowDown", "INPUT m t0");
    assert.isTrue(await page.getByLabel("m t0").isChecked());
    await press(page, "Escape", "item:t0");
    await page.close();
  }, 60_000);

  it("keeps the focus in the table when its last row goes", async () => {
    const page = await open("grid&controls&count=1");
    await page.getByRole("button", { name: "Remove t0" }).click();
    await page.getByText("No data").waitFor();
    await settles(
      () =>
        page.evaluate(() =>
          document.activeElement?.classList.contains(
            "astryx-table-scroll-wrapper",
          ),
        ),
      true,
      "the scroll region has the focus",
    );
    await page.close();
  }, 60_000);

  it("pins columns that share the free space side by side", async () => {
    const page = await open("sticky&shares");
    const lefts = () =>
      page.evaluate(() =>
        [...document.querySelectorAll("tbody tr:first-child td")].map((cell) =>
          Math.round(cell.getBoundingClientRect().left),
        ),
      );
    const [name, owner] = await lefts();
    await page.locator(".astryx-table-scroll-wrapper").evaluate((region) => {
      region.scrollTo(1000, 0);
    });
    await page.waitForTimeout(100);
    assert.deepStrictEqual((await lefts()).slice(0, 2), [name, owner]);
    await page.close();
  }, 60_000);
});
