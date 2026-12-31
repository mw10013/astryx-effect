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

const waitTwoFrames = (page: Page) =>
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

  it.each(["dropdown", "context"])(
    "tracks a held finger across %s rows and picks only the release",
    async (kind) => {
      const page = await open({ hasTouch: true, isMobile: true });
      if (kind === "dropdown") await button(page, "View").tap();
      else await page.getByText("the reference").click({ button: "right" });
      const client = await page.context().newCDPSession(page);
      const send = async (
        type: "touchStart" | "touchMove" | "touchEnd" | "touchCancel",
        name?: string,
      ) => {
        const touchPoints = name
          ? [
              await checkbox(page, name).evaluate((row) => {
                const box = row.getBoundingClientRect();
                return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
              }),
            ]
          : [];
        await client.send("Input.dispatchTouchEvent", { type, touchPoints });
      };
      const pressed = page.locator("[data-astryx-press]");
      await send("touchStart", "Grid");
      await pressed.waitFor({ timeout: 3000 });
      await send("touchCancel");
      for (const reason of ["blur", "second touch"]) {
        await send("touchStart", "Grid");
        await pressed.waitFor({ timeout: 3000 });
        if (reason === "blur") {
          await page.evaluate(() => window.dispatchEvent(new Event("blur")));
        } else {
          await client.send("Input.dispatchTouchEvent", {
            type: "touchStart",
            touchPoints: [{ id: 1, x: 1, y: 1 }],
          });
        }
        assert.equal(await pressed.count(), 0);
        await send("touchEnd");
        await waitTwoFrames(page);
        assert.equal(await page.locator("output").textContent(), "");
      }
      assert.equal(await pressed.count(), 0);
      await waitForLog(page, "");
      await send("touchStart", "Grid");
      await pressed.waitFor({ timeout: 3000 });
      const color = await pressed.evaluate(
        (row) => getComputedStyle(row).backgroundColor,
      );
      assert.notEqual(color, "rgba(0, 0, 0, 0)");
      await send("touchMove", "Guides");
      await pressed.waitFor({ state: "detached", timeout: 3000 });
      await send("touchMove", "Rulers");
      await pressed.waitFor({ timeout: 3000 });
      assert.equal(
        await checkbox(page, "Rulers").getAttribute("data-astryx-press"),
        "on",
      );
      await send("touchEnd");
      await waitForLog(page, "rulers:true");
    },
    60_000,
  );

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

const isOutside = (menu: Locator, text: string) =>
  menu.evaluate(
    (node, words) =>
      !node.textContent.includes(words) &&
      node.parentElement?.textContent.includes(words) === true,
    text,
  );

describe("menu filter field", () => {
  const openLabels = async () => {
    const page = await open();
    await button(page, "Labels").press("Enter");
    const field = page.getByRole("searchbox", { name: "Filter labels" });
    await waitForFocus(field);
    return { page, field, menu: page.getByRole("menu", { name: "Labels" }) };
  };

  it("filters the rows and picks one with focus in the field", async () => {
    const { page, field, menu } = await openLabels();
    const dividers = menu.getByRole("separator");
    assert.strictEqual(await dividers.count(), 1);
    await page.keyboard.type("feat", { delay: 30 });
    await checkbox(page, "Bug").waitFor({ state: "hidden" });
    assert.strictEqual(await dividers.count(), 0);
    await page.keyboard.press("ArrowDown");
    const feature = checkbox(page, "Feature");
    await page.waitForFunction(
      (id) =>
        document.activeElement?.getAttribute("aria-activedescendant") === id,
      await feature.getAttribute("id"),
    );
    await page.waitForFunction(
      (node) =>
        node !== null &&
        getComputedStyle(node).backgroundColor !== "rgba(0, 0, 0, 0)",
      await feature.elementHandle(),
    );
    await page.keyboard.press("Enter");
    await waitForLog(page, "Feature:true");
    assert.strictEqual(await feature.getAttribute("aria-checked"), "true");
    assert.isTrue(await menu.isVisible());
    await waitForFocus(field);
  }, 60_000);

  it("says when no row matches, and clears", async () => {
    const { page, field, menu } = await openLabels();
    await field.fill("zebra");
    await page.getByRole("status").getByText("No label matches").waitFor();
    assert.isTrue(await isOutside(menu, "No label matches"));
    await menu.locator("xpath=..").locator("button").click();
    await checkbox(page, "Bug").waitFor();
    assert.strictEqual(await field.inputValue(), "");
    await waitForFocus(field);
  }, 60_000);

  it("closes on Escape, returns focus and empties the field", async () => {
    const { page, field, menu } = await openLabels();
    await page.keyboard.type("bug", { delay: 30 });
    await page.keyboard.press("Escape");
    await menu.waitFor({ state: "hidden" });
    await waitForFocus(button(page, "Labels"));
    await page.keyboard.press("Enter");
    await waitForFocus(field);
    assert.strictEqual(await field.inputValue(), "");
  }, 60_000);
});

describe("menu header, footer and footer items", () => {
  const openFolders = async () => {
    const page = await open();
    await button(page, "Folders").press("Enter");
    const menu = page.getByRole("menu", { name: "Folders", exact: true });
    await waitForFocus(row(page, "Folder 0"));
    await page.waitForFunction(
      () =>
        !document
          .getAnimations()
          .some(({ playState }) => playState === "running"),
    );
    return { page, menu };
  };
  const row = (page: Page, name: string) =>
    page.getByRole("menuitem", { name, exact: true });

  it("draws the header and the footer outside the menu", async () => {
    const { page, menu } = await openFolders();
    assert.isTrue(await isOutside(menu, "Move to"));
    assert.isTrue(await isOutside(menu, "20 folders"));
    assert.strictEqual(await menu.getByRole("menuitem").count(), 21);
    await page.keyboard.press("Tab");
    await menu.waitFor({ state: "hidden" });
  }, 60_000);

  it("keeps a footer item in place, and the keys reach it", async () => {
    const { page } = await openFolders();
    const create = row(page, "Create folder");
    const before = await create.boundingBox();
    await page.keyboard.type("Folder 9");
    await waitForFocus(row(page, "Folder 9"));
    await page.keyboard.press("End");
    await waitForFocus(create);
    await page.keyboard.press("ArrowUp");
    await waitForFocus(row(page, "Folder 19"));
    assert.strictEqual((await create.boundingBox())?.y, before?.y);
    const last = await row(page, "Folder 19").boundingBox();
    if (last === null || before === null) throw new Error("not drawn");
    assert.isAtMost(last.y + last.height, before.y);
    // The kit starts a new search 500ms after the last letter.
    await page.waitForTimeout(600);
    await page.keyboard.type("cr");
    await waitForFocus(create);
    await page.keyboard.press("Enter");
    await waitForLog(page, "create:undefined");
    await waitForFocus(button(page, "Folders"));
  }, 60_000);

  it("keeps the field's caret and focus through a new header and a press on content", async () => {
    const page = await open();
    await button(page, "Pinned").click();
    const field = page.getByRole("searchbox", { name: "Find" });
    await waitForFocus(field);
    await page.getByText("Shared with your team").click();
    await page.keyboard.type("fol", { delay: 30 });
    await page.getByText("Results").waitFor();
    assert.strictEqual(await field.inputValue(), "fol");
    await waitForFocus(field);
  }, 60_000);

  it("names a footer's group apart, draws a pinned row once, and scrolls to the last", async () => {
    const page = await open();
    await button(page, "Pinned").click();
    await page
      .getByRole("group", { name: "People" })
      .getByRole("menuitem", { name: "Ann" })
      .waitFor();
    await page
      .getByRole("group", { name: "Folders" })
      .getByRole("menuitem", { name: "Folder 0" })
      .waitFor();
    const share = page.getByRole("menuitem", { name: "Share" });
    assert.strictEqual(await share.count(), 1);
    await page.getByRole("menuitem", { name: "Folder 0" }).hover();
    await page.mouse.wheel(0, 2000);
    await page.waitForFunction(
      (node) => {
        const box = node?.getBoundingClientRect();
        return (
          box !== undefined &&
          node?.contains(
            document.elementFromPoint(box.x + 20, box.y + box.height / 2),
          )
        );
      },
      await share.elementHandle(),
    );
    await share.click();
    await page.getByRole("menuitem", { name: "Link" }).waitFor();
  }, 60_000);

  it("keeps the keys after a press on the header", async () => {
    const { page } = await openFolders();
    await page.getByText("Move to", { exact: true }).click();
    await page.keyboard.press("End");
    await waitForFocus(row(page, "Create folder"));
  }, 60_000);

  it("focuses the menu when the pointer opens it", async () => {
    const page = await open();
    await button(page, "Folders").click();
    await waitForFocus(page.getByRole("menu", { name: "Folders" }));
  }, 60_000);
});

describe("submenus", () => {
  const openLabels = async (page: Page) => {
    await button(page, "More").press("Enter");
    await waitForFocus(page.getByRole("menuitem", { name: "Rename" }));
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowRight");
    const field = page.getByRole("searchbox", { name: "Find a label" });
    await waitForFocus(field);
    return field;
  };

  it("takes a width and a test id", async () => {
    const page = await open();
    await openLabels(page);
    const menu = page.getByTestId("label-menu");
    assert.strictEqual(await menu.getAttribute("role"), "menu");
    assert.strictEqual(
      await menu.evaluate(
        (node) => node.parentElement?.parentElement?.offsetWidth,
      ),
      260,
    );
  }, 60_000);

  it("keeps keys typed in its field from the parent menu's typeahead", async () => {
    const page = await open();
    const field = await openLabels(page);
    await page.keyboard.type("ure", { delay: 30 });
    await waitTwoFrames(page);
    assert.strictEqual(await field.inputValue(), "ure");
    await waitForFocus(field);
  }, 60_000);

  it("filters and picks in a submenu that hover opened", async () => {
    const page = await open();
    await button(page, "More").click();
    await page.getByRole("menuitem", { name: "Label as" }).hover();
    const field = page.getByRole("searchbox", { name: "Find a label" });
    await field.click();
    await page.keyboard.type("doc", { delay: 30 });
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await waitForLog(page, "Docs:undefined");
    await page.getByRole("menu").first().waitFor({ state: "hidden" });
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
    await waitTwoFrames(page);
    await waitForLog(page, "pressed New organization");
    await globex.click();
    await page.waitForURL("**/#globex");
  }, 60_000);
});
