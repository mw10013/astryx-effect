import { assert, describe, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";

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
