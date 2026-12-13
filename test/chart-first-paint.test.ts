import path from "node:path";

import { assert, describe, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import { chromium } from "playwright";
import { createServer } from "vite";

describe("Chart first paint", () => {
  it("draws reference-line labels and error-bar caps where and as large as the measured chart does", async () => {
    const server = await createServer({
      configFile: false,
      root: path.join(import.meta.dirname, "chart-first-paint-client"),
      cacheDir: path.join(
        import.meta.dirname,
        "../node_modules/.vite/chart-first-paint",
      ),
      server: { port: 0, host: "127.0.0.1" },
      logLevel: "silent",
      plugins: [stylex.vite({ dev: true, classNamePrefix: "app" })],
    });
    const browser = await chromium.launch();
    try {
      await server.listen();
      const page = await browser.newPage({
        viewport: { width: 800, height: 800 },
      });
      await page.goto(server.resolvedUrls?.local[0] ?? "");
      await page.locator('[data-chart="first-paint"][data-ready]').waitFor();
      await page
        .locator('[data-chart="measured"] g[transform][pointer-events="none"]')
        .nth(6)
        .waitFor();

      const badges = (chart: string) =>
        page.evaluate((selector) => {
          const root = document.querySelector(selector);
          const origin = root?.getBoundingClientRect();
          return [
            ...(root?.querySelectorAll('g[pointer-events="none"] > rect') ??
              []),
          ].map((rect) => {
            const { x, y, width, height } = rect.getBoundingClientRect();
            return {
              x: x - (origin?.x ?? 0),
              y: y - (origin?.y ?? 0),
              width,
              height,
            };
          });
        }, `[data-chart="${chart}"]`);
      const measured = await badges("measured");
      const firstPaint = await badges("first-paint");
      assert.lengthOf(measured, 7);
      assert.lengthOf(firstPaint, 7);
      measured.forEach((badge, i) => {
        const before = firstPaint[i];
        if (before === undefined) throw new Error("no first-paint badge");
        for (const side of ["x", "y", "width", "height"] as const)
          assert.closeTo(before[side], badge[side], 1, side);
      });

      // A cap's stroke is what a pointer hits, so its drawn size is the
      // extent of the points that hit it, scanned in eighths of a pixel.
      const caps = (chart: string) =>
        page.evaluate((selector) => {
          const root = document.querySelector(selector);
          const origin = root?.getBoundingClientRect();
          const STEP = 0.125;
          const extent = (hits: (offset: number) => boolean) => {
            let count = 0;
            for (let offset = -20; offset <= 20; offset += STEP)
              if (hits(offset)) count += 1;
            return count * STEP;
          };
          const whiskers =
            root?.querySelectorAll("svg > g > svg > g:last-child > g > g") ??
            [];
          return [...whiskers].flatMap((whisker) =>
            [...whisker.children].slice(1).map((cap) => {
              const box = cap.getBoundingClientRect();
              const cx = box.x + box.width / 2;
              const cy = box.y + box.height / 2;
              return {
                x: cx - (origin?.x ?? 0),
                y: cy - (origin?.y ?? 0),
                width: extent(
                  (dx) => document.elementFromPoint(cx + dx, cy) === cap,
                ),
                height: extent(
                  (dy) => document.elementFromPoint(cx, cy + dy) === cap,
                ),
              };
            }),
          );
        }, `[data-chart="${chart}"]`);
      const measuredCaps = await caps("measured");
      const firstPaintCaps = await caps("first-paint");
      assert.lengthOf(measuredCaps, 8);
      assert.lengthOf(firstPaintCaps, 8);
      measuredCaps.forEach((cap, i) => {
        const before = firstPaintCaps[i];
        if (before === undefined) throw new Error("no first-paint cap");
        assert.closeTo(before.x, cap.x, 1, "x");
        assert.closeTo(before.y, cap.y, 1, "y");
        for (const { width, height } of [cap, before]) {
          assert.closeTo(width, 10, 0.25, "capWidth");
          assert.closeTo(height, 4, 0.25, "strokeWidth");
        }
      });
    } finally {
      await browser.close();
      await server.close();
    }
  }, 60_000);
});
