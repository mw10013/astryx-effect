import { assert, describe, it } from "@effect/vitest";
import type { BrowserContextOptions, Locator, Page } from "playwright";

import { clientPages } from "./browser.ts";

const newPage = clientPages("menu-rows");

const open = async (options?: BrowserContextOptions) => {
  const page = await newPage(options);
  await page.goto("/");
  await button(page, "View").waitFor();
  return page;
};

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

const checkbox = (page: Page, name: string) =>
  page.getByRole("menuitemcheckbox", { name, exact: true });

const waitForFocus = async (locator: Locator) => {
  const element = await locator.elementHandle();
  await locator
    .page()
    .waitForFunction((node) => document.activeElement === node, element);
};

const waitForLog = (page: Page, text: string) =>
  page.waitForFunction(
    (log) => document.querySelector("output")?.textContent === log,
    text,
  );

/** Two frames, for what must not happen. */
const settle = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            resolve();
          });
        });
      }),
  );

describe("menu checkbox rows and groups", () => {
  it("toggles a checkbox row and leaves the menu open", async () => {
    const page = await open();
    await button(page, "View").press("Enter");
    const grid = checkbox(page, "Grid");
    await waitForFocus(grid);
    assert.strictEqual(await grid.getAttribute("aria-checked"), "true");
    await page.keyboard.press("Enter");
    await waitForLog(page, "grid:false");
    assert.strictEqual(await grid.getAttribute("aria-checked"), "false");
    await grid.click();
    await waitForLog(page, "grid:false,grid:true");
    assert.isTrue(await page.getByRole("menu").isVisible());
    await checkbox(page, "Rulers").click();
    await page.getByRole("menu").waitFor({ state: "hidden" });
    await waitForLog(page, "grid:false,grid:true,rulers:true");
  }, 60_000);

  it("names a group by its title, and keys skip the title and the content", async () => {
    const page = await open();
    await button(page, "View").press("Enter");
    await waitForFocus(checkbox(page, "Grid"));
    const group = page.getByRole("group", { name: "Lines", exact: true });
    assert.strictEqual(await group.getByRole("menuitem").count(), 1);
    await page.keyboard.press("ArrowDown");
    await waitForFocus(checkbox(page, "Rulers"));
    await page.keyboard.press("ArrowDown");
    await waitForFocus(checkbox(page, "Guides"));
    await page.keyboard.press("Enter");
    await page.keyboard.press("ArrowDown");
    await waitForFocus(page.getByRole("menuitem", { name: "Lock" }));
    await waitForLog(page, "");
  }, 60_000);

  it("puts the marker at the row's end for a finger, which picks it", async () => {
    const page = await open({ hasTouch: true, isMobile: true });
    await button(page, "View").tap();
    const grid = checkbox(page, "Grid");
    await grid.waitFor();
    const [label, marker] = await grid.evaluate((row) => {
      const range = document.createRange();
      const walker = document.createTreeWalker(row, NodeFilter.SHOW_TEXT);
      range.selectNodeContents(walker.nextNode() ?? row);
      return [
        range.getBoundingClientRect().left,
        row.firstElementChild?.getBoundingClientRect().left ?? 0,
      ];
    });
    assert.isAbove(marker, label);
    await grid.tap();
    await waitForLog(page, "grid:false");
    assert.isTrue(await page.getByRole("menu").isVisible());
  }, 60_000);

  it("gives a context menu and a breadcrumb the same rows", async () => {
    const page = await open();
    await page.getByText("the reference").click({ button: "right" });
    await checkbox(page, "Grid").click();
    await waitForLog(page, "grid:false");
    await page.getByRole("group", { name: "Lines" }).waitFor();
    await page.keyboard.press("Escape");
    await page.getByRole("menu").waitFor({ state: "hidden" });
    await button(page, "Files").click();
    await checkbox(page, "Grid").click();
    await waitForLog(page, "grid:false,grid:true");
    await page.getByRole("group", { name: "Lines" }).waitFor();
  }, 60_000);

  it("lays a span area out in its line of prose", async () => {
    const page = await open();
    const area = await page.getByText("the reference").boundingBox();
    const prose = await page.locator("[data-prose]").boundingBox();
    assert.isNotNull(area);
    assert.isNotNull(prose);
    assert.isBelow(prose.height, 2 * area.height);
    assert.isBelow(area.width, prose.width / 2);
  }, 60_000);
});

describe("menu header and footer", () => {
  it("walks the header, the rows as one stop and the footer with Tab", async () => {
    const page = await open();
    const trigger = button(page, "Labels");
    assert.strictEqual(await trigger.getAttribute("aria-haspopup"), "dialog");
    await trigger.press("Enter");
    const dialog = page.getByRole("dialog", { name: "Labels", exact: true });
    await dialog.getByRole("menu", { name: "Labels" }).waitFor();
    const filter = dialog.getByRole("textbox", { name: "Filter labels" });
    const footer = dialog.getByRole("button", { name: "New label" });
    await waitForFocus(checkbox(page, "Bug"));
    await page.keyboard.press("ArrowDown");
    await waitForFocus(checkbox(page, "Docs"));
    await page.keyboard.press("Tab");
    await waitForFocus(footer);
    await page.keyboard.press("Tab");
    await waitForFocus(filter);
    await page.keyboard.press("Tab");
    await waitForFocus(checkbox(page, "Docs"));
    await page.keyboard.press("Shift+Tab");
    await waitForFocus(filter);
    await page.keyboard.press("Shift+Tab");
    await waitForFocus(footer);
    await page.keyboard.press("Enter");
    await waitForLog(page, "pressed New label");
    assert.isTrue(await dialog.isVisible());
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    await waitForFocus(trigger);
  }, 60_000);

  it("keeps focus in a field that filters the rows away", async () => {
    const page = await open();
    await button(page, "Labels").press("Enter");
    await waitForFocus(checkbox(page, "Bug"));
    const filter = page.getByRole("textbox", { name: "Filter labels" });
    await filter.click();
    await page.keyboard.type("feat", { delay: 30 });
    await checkbox(page, "Bug").waitFor({ state: "detached" });
    await settle(page);
    assert.strictEqual(await filter.inputValue(), "feat");
    await waitForFocus(filter);
    await page.keyboard.press("Tab");
    await waitForFocus(page.getByRole("menu", { name: "Labels" }));
    await page.keyboard.press("ArrowDown");
    await waitForFocus(page.getByRole("menuitemcheckbox", { name: "Feature" }));
    await page.keyboard.press("Enter");
    await waitForLog(page, "Feature:true");
  }, 60_000);

  it("closes on Tab when the regions hold no control", async () => {
    const page = await open();
    await button(page, "Note").press("Enter");
    const dialog = page.getByRole("dialog", { name: "Note" });
    await waitForFocus(page.getByRole("menuitem", { name: "Grid" }));
    await page.keyboard.press("Tab");
    await dialog.waitFor({ state: "hidden" });
  }, 60_000);
});

describe("submenus", () => {
  const openLabels = async (page: Page) => {
    await button(page, "More").press("Enter");
    await waitForFocus(page.getByRole("menuitem", { name: "Rename" }));
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowRight");
    const dialog = page.getByRole("dialog", { name: "Label as" });
    await dialog.waitFor();
    return dialog;
  };

  it("takes a header, a width and a test id", async () => {
    const page = await open();
    const dialog = await openLabels(page);
    const row = page.getByRole("menuitem", { name: "Label as" });
    assert.strictEqual(await row.getAttribute("aria-haspopup"), "dialog");
    assert.strictEqual(
      await page.getByTestId("label-menu").getAttribute("role"),
      "menu",
    );
    const width = await dialog.evaluate((node) =>
      node instanceof HTMLElement ? node.offsetWidth : 0,
    );
    assert.strictEqual(width, 260);
  }, 60_000);

  it("keeps the keys typed in its header, and Escape closes it alone", async () => {
    const page = await open();
    const dialog = await openLabels(page);
    const filter = dialog.getByRole("textbox", { name: "Find a label" });
    await filter.focus();
    // Typeahead in the parent would take "r" to Rename, and ArrowLeft would
    // close the submenu.
    await page.keyboard.type("ure", { delay: 30 });
    await page.keyboard.press("ArrowLeft");
    await settle(page);
    assert.strictEqual(await filter.inputValue(), "ure");
    await waitForFocus(filter);
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    await waitForFocus(page.getByRole("menuitem", { name: "Label as" }));
    assert.isTrue(await page.getByRole("menu", { name: "More" }).isVisible());
  }, 60_000);

  it("stays open as the pointer leaves while its field has focus", async () => {
    const page = await open();
    await button(page, "More").click();
    await page.getByRole("menuitem", { name: "Label as" }).hover();
    const dialog = page.getByRole("dialog", { name: "Label as" });
    await dialog.waitFor();
    const filter = dialog.getByRole("textbox", { name: "Find a label" });
    await filter.click();
    const field = await filter.boundingBox();
    if (field === null) throw new Error("the field is not drawn");
    // Straight up from the field, since a row under the pointer takes focus.
    await page.mouse.move(field.x + 100, field.y - 60, { steps: 8 });
    await page.waitForTimeout(600);
    assert.isTrue(await dialog.isVisible());
    await waitForFocus(filter);
  }, 60_000);

  it("says Loading while its rows load", async () => {
    const page = await open();
    await button(page, "More").press("Enter");
    const status = page.getByRole("menu", { name: "More" }).getByRole("status");
    await status.filter({ hasText: "Loading" }).waitFor({ state: "attached" });
    await page.getByText("Toggle loading").evaluate((node) => {
      if (node instanceof HTMLElement) node.click();
    });
    await page.waitForFunction(
      () =>
        document.querySelector('[role="menu"] [role="status"]')?.textContent ===
        "",
    );
  }, 60_000);
});

describe("NavHeadingMenu", () => {
  it("sends an action row's message and follows a link row", async () => {
    const page = await open();
    await button(page, "Acme, Open menu").press("Enter");
    const globex = page.getByRole("menuitem", { name: "Globex" });
    await waitForFocus(globex);
    await page.keyboard.press("ArrowDown");
    const action = page.getByRole("menuitem", { name: "New organization" });
    await waitForFocus(action);
    await page.keyboard.press("Enter");
    await waitForLog(page, "pressed New organization");
    await action.waitFor({ state: "hidden" });
    await button(page, "Acme, Open menu").press("Enter");
    await waitForFocus(globex);
    await page.keyboard.press("End");
    await waitForFocus(page.getByRole("menuitem", { name: "Leave" }));
    await page.keyboard.press("Enter");
    await settle(page);
    await waitForLog(page, "pressed New organization");
    await globex.click();
    await page.waitForURL("**/#globex");
  }, 60_000);
});
