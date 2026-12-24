import path from "node:path";

import { assert, describe, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import { chromium } from "playwright";
import { createServer } from "vite";

const PHONE = { width: 390, height: 664 };

/** How far down its 3000px the page is scrolled before each drag. */
const PAGE = 500;

interface Scrolled {
  readonly menu: number;
  readonly end: number;
  readonly page: number;
  /** Whether each move was canceled, so no engine scrolls anything with it. */
  readonly held: boolean;
}

const servePage = () =>
  createServer({
    configFile: false,
    root: path.join(import.meta.dirname, "context-menu-client"),
    cacheDir: path.join(
      import.meta.dirname,
      "../node_modules/.vite/context-menu",
    ),
    server: { port: 0, host: "127.0.0.1" },
    logLevel: "silent",
    plugins: [stylex.vite({ dev: true, classNamePrefix: "app" })],
  });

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
  const server = await servePage();
  const browser = await chromium.launch();
  try {
    await server.listen();
    const context = await browser.newContext({
      viewport: PHONE,
      hasTouch: true,
      isMobile: true,
    });
    const page = await context.newPage();
    await page.goto(`${server.resolvedUrls?.local[0] ?? ""}${search}`);
    await page.getByText("Area").waitFor();
    await page.evaluate((top) => {
      window.scrollTo(0, top);
      window.addEventListener("touchmove", (event) => {
        document.body.dataset.held = String(event.defaultPrevented);
      });
    }, PAGE);

    const cdp = await context.newCDPSession(page);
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
          held: document.body.dataset.held === "true",
        }));
      },
      scrollToEnd: () =>
        menu.evaluate((el) => {
          el.scrollTop = el.scrollHeight;
        }),
    });
  } finally {
    await browser.close();
    await server.close();
  }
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
        assert.isFalse(scrolled.held);
        await menu.scrollToEnd();
        const bottom = await menu.drag(-120);
        assert.deepStrictEqual([bottom.menu, bottom.page], [bottom.end, PAGE]);
      }),
    60_000,
  );

  // WebKit ignores `overscroll-behavior` on a menu with nothing to scroll and
  // Chromium does not, so the page staying still here proves nothing for iOS.
  it(
    "holds a drag on a menu that fits",
    () =>
      withMenu("?rows=6", async (menu) => {
        const down = await menu.drag(100);
        assert.deepStrictEqual([down.held, down.page], [true, PAGE]);
        const up = await menu.drag(-100);
        assert.deepStrictEqual([up.held, up.page], [true, PAGE]);
      }),
    60_000,
  );

  it("only closes on a press outside while it is still opening", async () => {
    const server = await servePage();
    const browser = await chromium.launch();
    try {
      await server.listen();
      const page = await browser.newPage();
      await page.goto(server.resolvedUrls?.local[0] ?? "");
      const menu = page.getByRole("menu", { name: "Actions" });
      await page.getByText("Area").waitFor();
      await page.addStyleTag({
        content: ":root { --duration-fast-max: 1500ms !important; }",
      });
      await page.evaluate(() => {
        document.addEventListener("mousedown", (event) => {
          if (
            event.button === 0 &&
            event.target instanceof Element &&
            event.target.textContent === "Area"
          )
            document.body.dataset.pressed = "area";
        });
      });

      await page.mouse.click(100, 300, { button: "right" });
      // Past its first frames, while the kit lets presses through a menu, and
      // well short of its end.
      await page.waitForFunction(() =>
        document
          .getAnimations()
          .some(
            (animation) =>
              animation instanceof CSSAnimation &&
              Number(animation.currentTime) > 100,
          ),
      );
      await page.mouse.click(600, 100);
      assert.isUndefined(
        await page.evaluate(() => document.body.dataset.pressed),
      );
      await menu.waitFor({ state: "hidden" });
    } finally {
      await browser.close();
      await server.close();
    }
  }, 60_000);
});
