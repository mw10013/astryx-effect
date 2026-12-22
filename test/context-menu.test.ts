import path from "node:path";

import { assert, describe, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import { chromium } from "playwright";
import { createServer } from "vite";

const PHONE = { width: 390, height: 664 };

describe("ContextMenu", () => {
  it.each([
    { name: "at its own cap", search: "", height: 300 },
    // The viewport less a 16px gutter at each end.
    { name: "at the viewport's", search: "?max=2000", height: 632 },
  ])(
    "scrolls a long menu $name under a finger and keeps the page still",
    async ({ search, height }) => {
      const server = await createServer({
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
        await page.evaluate(() => {
          window.scrollTo(0, 500);
        });

        const cdp = await context.newCDPSession(page);
        const touch = (
          type: "touchStart" | "touchMove" | "touchEnd",
          points: readonly { readonly x: number; readonly y: number }[],
        ) =>
          cdp.send("Input.dispatchTouchEvent", {
            type,
            touchPoints: [...points],
          });
        const menu = page.getByRole("menu", { name: "Actions" });

        await touch("touchStart", [{ x: 100, y: 300 }]);
        await menu.waitFor();
        // Past Chromium's own long press, or the release is a tap, whose focus
        // on the page closes the menu.
        await page.waitForTimeout(250);
        await touch("touchEnd", []);

        const box = await menu.boundingBox();
        assert.closeTo(box?.height ?? Infinity, height, 1);
        const x = (box?.x ?? 0) + (box?.width ?? 0) / 2;
        const y = (box?.y ?? 0) + (box?.height ?? 0) / 2;
        /** Drags one finger from the menu's middle and reads where both scrolled to. */
        const drag = async (distance: number) => {
          await touch("touchStart", [{ x, y }]);
          for (let step = 1; step <= 12; step += 1) {
            await touch("touchMove", [{ x, y: y + (distance * step) / 12 }]);
            await page.waitForTimeout(16);
          }
          await page.waitForTimeout(100);
          await touch("touchEnd", []);
          return menu.evaluate((el) => ({
            menu: el.scrollTop,
            end: el.scrollHeight - el.clientHeight,
            page: window.scrollY,
          }));
        };

        // Past the menu's top, where a phone would pull the page to refresh.
        const top = await drag(120);
        assert.deepStrictEqual([top.menu, top.page], [0, 500]);
        const scrolled = await drag(-120);
        assert.isAbove(scrolled.menu, 0);
        assert.strictEqual(scrolled.page, 500);
        // Past the menu's bottom.
        await menu.evaluate((el) => {
          el.scrollTop = el.scrollHeight;
        });
        const bottom = await drag(-120);
        assert.deepStrictEqual([bottom.menu, bottom.page], [bottom.end, 500]);
      } finally {
        await browser.close();
        await server.close();
      }
    },
    60_000,
  );
});
