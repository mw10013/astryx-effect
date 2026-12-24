import path from "node:path";

import { assert, describe, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import { type Browser, chromium, type Page } from "playwright";
import { createServer } from "vite";

const withShellPage = async (
  use: (browser: Browser, url: string) => Promise<void>,
) => {
  const server = await createServer({
    configFile: false,
    root: path.join(import.meta.dirname, "app-shell-client"),
    cacheDir: path.join(import.meta.dirname, "../node_modules/.vite/app-shell"),
    server: { port: 0, host: "127.0.0.1" },
    logLevel: "silent",
    plugins: [stylex.vite({ dev: true, classNamePrefix: "app" })],
  });
  const browser = await chromium.launch();
  try {
    await server.listen();
    await use(browser, server.resolvedUrls?.local[0] ?? "");
  } finally {
    await browser.close();
    await server.close();
  }
};

const PHONE = { width: 390, height: 640 };

const HEADING = "Acme Workspace";
const FOOTER = "Signed in as ada@example.com";

/** Opens the drawer over the long side nav, and waits for its slide in. */
const openNav = async (page: Page, url: string) => {
  await page.goto(`${url}?sideNav=long`);
  await page.getByRole("button", { name: "Open navigation" }).click();
  const drawer = page.getByRole("dialog", { name: "Navigation" });
  await drawer.waitFor();
  await page.waitForFunction(() => {
    const el = document.querySelector<HTMLElement>('[role="dialog"]');
    return (
      el !== null &&
      el.contains(document.activeElement) &&
      !Object.hasOwn(el.dataset, "startingStyle") &&
      el.getAnimations().length === 0
    );
  });
  return { drawer, nav: drawer.getByRole("navigation") };
};

type Nav = Awaited<ReturnType<typeof openNav>>;

/** The ends of a drag across one of the drawer's parts. */
const SPOTS = {
  heading: ({ drawer }: Nav) => drawer.getByText(HEADING, { exact: true }),
  footer: ({ drawer }: Nav) => drawer.getByText(FOOTER, { exact: true }),
  link: ({ drawer }: Nav) => drawer.getByRole("link", { name: "Inbox" }),
  padding: ({ nav }: Nav) => nav,
};
type Spot = keyof typeof SPOTS;

const endsOf = async (opened: Nav, spot: Spot) => {
  const target = SPOTS[spot](opened);
  await target.scrollIntoViewIfNeeded();
  const box = await target.boundingBox();
  assert.isNotNull(box);
  return {
    left: box.x + 1,
    right: box.x + box.width - 1,
    y: spot === "padding" ? box.y + 3 : box.y + box.height / 2,
  };
};

describe("AppShell at a phone's width", () => {
  // Astryx draws the menu button in its own bar without a top nav, and in a
  // top nav only through its TopNav's phone bar.
  it("puts the menu button in its own bar, or after a top nav given as a function", async () => {
    await withShellPage(async (browser, url) => {
      const page = await browser.newPage({
        viewport: { width: 375, height: 640 },
      });
      const menuButtons = async (query: string) => {
        await page.goto(`${url}${query}`);
        await page.getByRole("main").waitFor();
        // The shell reads the width after it mounts.
        await page.waitForFunction(
          () =>
            !document.querySelector(
              '[role="navigation"][aria-label="Side navigation"]',
            ),
        );
        return page.getByRole("button", { name: "Open navigation" }).count();
      };
      assert.deepStrictEqual(
        {
          none: await menuButtons(""),
          content: await menuButtons("?topNav=content"),
          function: await menuButtons("?topNav=function"),
        },
        { none: 1, content: 0, function: 1 },
      );
    });
  }, 60_000);

  // Astryx's TopNav keeps its heading and end content in the phone bar and
  // moves its items into the drawer, with no side nav needed.
  it("moves a TopNav's items into a drawer that a pick closes, with no side nav", async () => {
    await withShellPage(async (browser, url) => {
      const page = await browser.newPage({
        viewport: { width: 390, height: 640 },
      });
      await page.goto(`${url}?topNav=items&sideNav=none`);
      const toggle = page.getByRole("button", { name: "Open navigation" });
      await toggle.waitFor();
      const bar = page.getByRole("navigation", { name: "Top navigation" });
      const item = page.getByRole("link", { name: "Organizations" });
      assert.deepStrictEqual(
        {
          heading: await bar.getByText("Acme").isVisible(),
          end: await bar.getByText("ada@example.com").isVisible(),
          item: await item.count(),
        },
        { heading: true, end: true, item: 0 },
      );

      await toggle.click();
      const drawer = page.getByRole("dialog", { name: "Navigation" });
      await drawer.waitFor();
      await drawer.getByRole("link", { name: "Organizations" }).click();
      await drawer.waitFor({ state: "detached" });
      await page.waitForURL(/#organizations$/u);

      // Wide, the item is back in the bar and there is no menu button.
      await page.setViewportSize({ width: 1024, height: 640 });
      await item.waitFor();
      assert.strictEqual(await toggle.count(), 0);
    });
  }, 60_000);

  // Astryx's drawer has no swipe, so a mouse only selects in it.
  it("selects the drawer's text by a mouse drag either way, and stays open", async () => {
    await withShellPage(async (browser, url) => {
      const page = await browser.newPage({ viewport: PHONE });
      const drag = async (spot: Spot, direction: "left" | "right") => {
        const opened = await openNav(page, url);
        const { left, right, y } = await endsOf(opened, spot);
        const [from, to] =
          direction === "right" ? [left, right] : [right, left];
        await page.mouse.move(from, y);
        await page.mouse.down();
        await page.mouse.move(to, y, { steps: 10 });
        const swiping = await opened.drawer.evaluate((el) =>
          Object.hasOwn(el.dataset, "swiping"),
        );
        const selected = await page.evaluate(() => String(getSelection()));
        await page.mouse.up();
        // A release that closes the drawer shows on the next frames.
        await page.evaluate(
          () =>
            new Promise((resolve) => {
              requestAnimationFrame(() => requestAnimationFrame(resolve));
            }),
        );
        return {
          spot,
          direction,
          swiping,
          selected: spot === "heading" || spot === "footer" ? selected : null,
          expanded: await page
            .getByTestId("mobile-nav-toggle")
            .getAttribute("aria-expanded"),
        };
      };
      const expected = (
        [
          ["heading", HEADING],
          ["footer", FOOTER],
          ["link", null],
          ["padding", null],
        ] as const
      ).flatMap(([spot, selected]) =>
        (["left", "right"] as const).map((direction) => ({
          spot,
          direction,
          swiping: false,
          selected,
          expanded: "true",
        })),
      );
      const results = [];
      for (const { spot, direction } of expected)
        results.push(await drag(spot, direction));
      assert.deepStrictEqual(results, expected);
    });
  }, 60_000);

  it("closes the drawer on a touch swipe toward its edge", async () => {
    await withShellPage(async (browser, url) => {
      const context = await browser.newContext({
        hasTouch: true,
        viewport: PHONE,
      });
      const page = await context.newPage();
      const cdp = await context.newCDPSession(page);
      for (const spot of ["heading", "footer", "link", "padding"] as const) {
        const opened = await openNav(page, url);
        const { left, y } = await endsOf(opened, spot);
        const touch = (type: "touchStart" | "touchMove", x: number) =>
          cdp.send("Input.dispatchTouchEvent", {
            type,
            touchPoints: [{ x, y }],
          });
        await touch("touchStart", left);
        for (let step = 1; step <= 10; step++)
          await touch("touchMove", left + step * 24);
        await cdp.send("Input.dispatchTouchEvent", {
          type: "touchEnd",
          touchPoints: [],
        });
        await opened.drawer.waitFor({ state: "detached" });
      }
    });
  }, 60_000);

  it("fills the drawer below its header with the navigation, which scrolls", async () => {
    await withShellPage(async (browser, url) => {
      const page = await browser.newPage({ viewport: PHONE });
      const { drawer, nav } = await openNav(page, url);
      const drawerBox = await drawer.boundingBox();
      const navBox = await nav.boundingBox();
      assert.isNotNull(drawerBox);
      assert.isNotNull(navBox);
      assert.deepStrictEqual(
        { drawer: drawerBox.height, navEnd: navBox.y + navBox.height },
        { drawer: PHONE.height, navEnd: PHONE.height },
      );
      await page.mouse.move(navBox.x + 50, navBox.y + 100);
      await page.mouse.wheel(0, 5000);
      await page.waitForFunction(() => {
        const el = document.querySelector('[role="dialog"] nav');
        return (
          el !== null &&
          el.scrollTop > 0 &&
          Math.abs(el.scrollHeight - el.clientHeight - el.scrollTop) <= 1
        );
      });
    });
  }, 60_000);
});
