import path from "node:path";

import { assert, describe, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import { type Browser, chromium, type Locator, type Page } from "playwright";
import { createServer } from "vite";

const SIDES = ["end", "start"] as const;

const withDrawerPage = async (
  use: (browser: Browser, url: string) => Promise<void>,
) => {
  const server = await createServer({
    configFile: false,
    root: path.join(import.meta.dirname, "drawer-client"),
    cacheDir: path.join(import.meta.dirname, "../node_modules/.vite/drawer"),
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

const slideInEnds = (drawer: Locator) =>
  drawer.evaluate(
    (el) =>
      new Promise<void>((resolve) => {
        const settled = () => {
          if (
            Object.hasOwn(el.dataset, "startingStyle") ||
            el.getAnimations().length > 0
          )
            requestAnimationFrame(settled);
          else resolve();
        };
        settled();
      }),
  );

const openDrawer = async (page: Page) => {
  const trigger = page.getByRole("button", {
    name: "Show details",
    exact: true,
  });
  await trigger.click();
  const drawer = page.getByRole("dialog", { name: "Details" });
  await drawer.waitFor();
  await page.waitForFunction(() =>
    document.querySelector('[role="dialog"]')?.contains(document.activeElement),
  );
  await slideInEnds(drawer);
  return { trigger, drawer };
};

const BODY = "Wrote the first published program, in 1843";

const bodyBox = async (page: Page) => {
  const box = await page.getByText(BODY, { exact: true }).boundingBox();
  assert.isNotNull(box);
  return {
    left: box.x + 1,
    right: box.x + box.width - 1,
    y: box.y + box.height / 2,
  };
};

describe("Drawer", () => {
  it(
    "opens, closes on Escape and gives focus back to what opened it",
    () =>
      withDrawerPage(async (browser, url) => {
        const page = await browser.newPage();
        await page.goto(url);
        const { trigger, drawer } = await openDrawer(page);
        const box = await drawer.boundingBox();
        assert.deepStrictEqual(
          { x: box?.x, width: box?.width },
          { x: (page.viewportSize()?.width ?? 0) - 400, width: 400 },
        );

        await page.keyboard.press("Escape");
        await page.waitForFunction(
          () => document.querySelector("output")?.textContent === "open=false",
        );
        await drawer.waitFor({ state: "detached" });
        assert.isTrue(
          await trigger.evaluate((el) => el === document.activeElement),
        );
      }),
    60_000,
  );

  it(
    "selects its text by a mouse drag either way, and stays open",
    () =>
      withDrawerPage(async (browser, url) => {
        const page = await browser.newPage();
        const drag = async (side: string, direction: "left" | "right") => {
          await page.goto(`${url}?side=${side}`);
          await openDrawer(page);
          const { left, right, y } = await bodyBox(page);
          const [from, to] =
            direction === "right" ? [left, right] : [right, left];
          await page.mouse.move(from, y);
          await page.mouse.down();
          await page.mouse.move(to, y, { steps: 10 });
          const swiping = await page
            .getByRole("dialog", { name: "Details" })
            .evaluate((el) => Object.hasOwn(el.dataset, "swiping"));
          await page.mouse.up();
          return {
            side,
            direction,
            swiping,
            selected: await page.evaluate(() => String(getSelection())),
            output: await page.locator("output").textContent(),
          };
        };
        const results = [];
        for (const side of SIDES)
          for (const direction of ["left", "right"] as const)
            results.push(await drag(side, direction));
        assert.deepStrictEqual(
          results,
          SIDES.flatMap((side) =>
            (["left", "right"] as const).map((direction) => ({
              side,
              direction,
              swiping: false,
              selected: BODY,
              output: "open=true",
            })),
          ),
        );
      }),
    60_000,
  );

  it(
    "closes on a touch swipe across its text toward its edge",
    () =>
      withDrawerPage(async (browser, url) => {
        const context = await browser.newContext({ hasTouch: true });
        const page = await context.newPage();
        const cdp = await context.newCDPSession(page);
        for (const side of SIDES) {
          await page.goto(`${url}?side=${side}`);
          const { drawer } = await openDrawer(page);
          const { left, right, y } = await bodyBox(page);
          const [from, to] = side === "end" ? [left, right] : [right, left];
          const touch = (type: "touchStart" | "touchMove", x: number) =>
            cdp.send("Input.dispatchTouchEvent", {
              type,
              touchPoints: [{ x, y }],
            });
          await touch("touchStart", from);
          for (let step = 1; step <= 10; step++)
            await touch("touchMove", from + ((to - from) * step) / 10);
          await cdp.send("Input.dispatchTouchEvent", {
            type: "touchEnd",
            touchPoints: [],
          });
          await drawer.waitFor({ state: "detached" });
          assert.strictEqual(
            await page.locator("output").textContent(),
            "open=false",
          );
        }
      }),
    60_000,
  );
});
