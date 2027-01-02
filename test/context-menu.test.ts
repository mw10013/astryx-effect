import { assert, describe, it } from "@effect/vitest";

import { clientPages, overlapTests } from "./browser.ts";

overlapTests();
const newPage = clientPages("context-menu");

const PHONE = { width: 390, height: 664 };

/** How far down its 3000px the page is scrolled before each drag. */
const PAGE = 500;

interface Scrolled {
  readonly menu: number;
  readonly end: number;
  readonly page: number;
}

/**
 * Opens the page's menu with a long press on a phone-sized touch screen, and
 * hands `check` its height, a one-finger drag from its middle, and a way to
 * scroll it to its end.
 */
const withMenu = async (
  search: string,
  check: (menu: {
    readonly height: number;
    readonly drag: (distance: number) => Promise<Scrolled>;
    readonly scrollToEnd: () => Promise<void>;
  }) => Promise<void>,
) => {
  const page = await newPage({
    viewport: PHONE,
    hasTouch: true,
    isMobile: true,
  });
  await page.goto(`/${search}`);
  await page.getByText("Area").waitFor();
  await page.evaluate((top) => {
    window.scrollTo(0, top);
  }, PAGE);

  const cdp = await page.context().newCDPSession(page);
  const touch = (
    type: "touchStart" | "touchMove" | "touchEnd",
    ...touchPoints: { x: number; y: number }[]
  ) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
  const menu = page.getByRole("menu", { name: "Actions" });

  await touch("touchStart", { x: 100, y: 300 });
  await menu.waitFor();
  // Past Chromium's own long press, or the release is a tap, whose focus
  // on the page closes the menu.
  await page.waitForTimeout(250);
  await touch("touchEnd");

  const box = await menu.boundingBox();
  if (box === null) throw new Error("the menu has no box");
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await check({
    height: box.height,
    drag: async (distance) => {
      await touch("touchStart", { x, y });
      for (let step = 1; step <= 12; step += 1) {
        await touch("touchMove", { x, y: y + (distance * step) / 12 });
        await page.waitForTimeout(16);
      }
      await page.waitForTimeout(100);
      await touch("touchEnd");
      return menu.evaluate((el) => ({
        menu: el.scrollTop,
        end: el.scrollHeight - el.clientHeight,
        page: window.scrollY,
      }));
    },
    scrollToEnd: () =>
      menu.evaluate((el) => {
        el.scrollTop = el.scrollHeight;
      }),
  });
};

describe("ContextMenu", () => {
  it("opens the context sheet on a phone long press", async () => {
    const page = await newPage({
      viewport: PHONE,
      hasTouch: true,
      isMobile: true,
    });
    page.setDefaultTimeout(6000);
    await page.goto("/?auto");
    await page.getByText("Area").waitFor();
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x: 100, y: 160 }],
    });
    const dialog = page.getByRole("dialog", { name: "Actions" });
    await dialog.getByRole("button", { name: "Item 0", exact: true }).waitFor();
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await dialog.getByRole("button", { name: "Item 0", exact: true }).tap();
    await dialog.waitFor({ state: "hidden" });
  }, 30_000);

  it("forwards MoreMenu's presentation to Drawer on touch and Menu with a mouse", async () => {
    for (const hasTouch of [true, false]) {
      const page = await newPage({ viewport: PHONE, hasTouch });
      page.setDefaultTimeout(6000);
      await page.goto("/?more");
      const trigger = page.getByRole("button", { name: "More options" });
      if (hasTouch) {
        await trigger.tap();
        await page
          .getByRole("dialog", { name: "More options", exact: true })
          .getByRole("button", { name: "Item 0", exact: true })
          .tap();
      } else {
        await trigger.click();
        await page
          .getByRole("menuitem", { name: "Item 0", exact: true })
          .click();
      }
      await page.close();
    }
  }, 30_000);

  it("keeps the phone sheet at the top while dragging a held row down", async () => {
    const page = await newPage({
      viewport: PHONE,
      hasTouch: true,
      isMobile: true,
    });
    page.setDefaultTimeout(6000);
    await page.goto("/?more");
    await page.getByRole("button", { name: "More options" }).tap();
    const sheet = page.getByRole("dialog");
    const item = (index: number) =>
      sheet.getByRole("button", { name: `Item ${String(index)}`, exact: true });
    await item(0).waitFor();
    const client = await page.context().newCDPSession(page);
    const point = (index: number) =>
      item(index).evaluate((row) => {
        const box = row.getBoundingClientRect();
        return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
      });
    await item(0).tap({ trial: true });
    const start = await point(0);
    await client.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [start],
    });
    await sheet.locator("[data-astryx-press]").waitFor();
    for (const index of [1, 2, 3]) {
      await client.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [await point(index)],
      });
      await page.evaluate(
        () =>
          new Promise((resolve) => {
            requestAnimationFrame(resolve);
          }),
      );
      assert.closeTo((await point(0)).y, start.y, 1);
    }
    assert.equal(await item(3).getAttribute("data-astryx-press"), "on");
    await client.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await sheet.waitFor({ state: "hidden" });
  }, 30_000);

  it("settles a resized MoreMenu sheet and returns focus to its trigger", async () => {
    const page = await newPage({ viewport: PHONE, hasTouch: true });
    page.setDefaultTimeout(6000);
    await page.goto("/?more");
    const trigger = page.getByRole("button", { name: "More options" });
    await trigger.press("Enter");
    const sheet = page.getByRole("dialog", {
      name: "More options",
      exact: true,
    });
    await sheet.getByRole("button", { name: "Item 0", exact: true }).waitFor();
    await page.setViewportSize({ width: 1000, height: 800 });
    await page.keyboard.press("Escape");
    await page.locator('[data-settled-closed="true"]').waitFor();
    await page.waitForFunction(
      () =>
        document.activeElement?.getAttribute("aria-label") === "More options",
    );
    await trigger.press("Enter");
    await page.getByRole("menuitem", { name: "Item 0", exact: true }).waitFor();
  }, 30_000);

  it.each([
    { cap: "its 300px cap", search: "", height: 300 },
    // The viewport less a 16px gutter at each end.
    { cap: "the viewport", search: "?max=2000", height: 632 },
  ])(
    "scrolls a menu longer than $cap under a finger, and not the page",
    ({ search, height }) =>
      withMenu(search, async (menu) => {
        assert.closeTo(menu.height, height, 1);
        // Past the menu's top, where a phone would pull the page to refresh.
        const top = await menu.drag(120);
        assert.deepStrictEqual([top.menu, top.page], [0, PAGE]);
        const scrolled = await menu.drag(-40);
        assert.isAbove(scrolled.menu, 0);
        assert.strictEqual(scrolled.page, PAGE);
        await menu.scrollToEnd();
        const bottom = await menu.drag(-120);
        assert.deepStrictEqual([bottom.menu, bottom.page], [bottom.end, PAGE]);
      }),
    60_000,
  );

  it("takes a press outside while it is still opening", async () => {
    const page = await newPage();
    await page.goto("/");
    await page.getByText("Area").waitFor();
    await page.addStyleTag({
      content: "* { animation-duration: 2s !important }",
    });
    const button = await page.getByRole("button").boundingBox();
    assert.isNotNull(button);
    await page.mouse.click(300, 300, { button: "right" });
    const menu = page.getByRole("menu", { name: "Actions" });
    await menu.waitFor();
    // The kit's blocker takes presses once the popup has started.
    await page.locator("[role=menu]:not([data-starting-style])").waitFor();
    if (button !== null) await page.mouse.click(button.x + 5, button.y + 5);
    await menu.waitFor({ state: "hidden" });
    await page.getByRole("button", { name: "Delete", exact: true }).waitFor();
  }, 60_000);
});
