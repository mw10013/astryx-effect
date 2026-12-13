import path from "node:path";

import { assert, describe, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import { chromium } from "playwright";
import { createServer } from "vite";

describe("Chart press", () => {
  it("emits the pressed row's index and x from a bar's band and a line point's stretch, with a pointer cursor only when pressable", async () => {
    const server = await createServer({
      configFile: false,
      root: path.join(import.meta.dirname, "chart-press-client"),
      cacheDir: path.join(
        import.meta.dirname,
        "../node_modules/.vite/chart-press",
      ),
      server: { port: 0, host: "127.0.0.1" },
      logLevel: "silent",
      plugins: [stylex.vite({ dev: true, classNamePrefix: "app" })],
    });
    const browser = await chromium.launch();
    try {
      await server.listen();
      const page = await browser.newPage();
      await page.goto(server.resolvedUrls?.local[0] ?? "");
      await page.locator("output").waitFor();
      const shows = async (text: string) => {
        await page.waitForFunction(
          (expected) =>
            document.querySelector("output")?.textContent === expected,
          text,
        );
      };
      const columns = (chart: string) =>
        page.locator(`[data-chart="${chart}"] rect[fill="transparent"]`);

      const bars = columns("bars");
      await bars.nth(2).waitFor();
      assert.strictEqual(await bars.count(), 3, "one column per bar");
      assert.deepStrictEqual(
        await bars.evaluateAll((rects) =>
          rects.map((rect) => getComputedStyle(rect).cursor),
        ),
        ["pointer", "pointer", "pointer"],
      );
      await bars.nth(1).click();
      await shows("bars:1:Boots");

      // Day 5's stretch starts halfway from day 2, so a click near the
      // right edge of the plot lands on it, away from the point itself.
      const lines = columns("lines");
      assert.strictEqual(await lines.count(), 3, "one column per point");
      const last = await lines.nth(2).boundingBox();
      assert.isNotNull(last);
      if (last !== null)
        await page.mouse.click(last.x + 4, last.y + last.height / 2);
      await shows("lines:2:5");
      await lines.nth(0).click();
      await shows("lines:0:1");

      assert.strictEqual(
        await columns("plain").count(),
        0,
        "no columns without isPointPressable or tooltip",
      );
      const plainCursors = await page
        .locator('[data-chart="plain"] svg *')
        .evaluateAll((nodes) =>
          nodes.map((node) => getComputedStyle(node).cursor),
        );
      assert.notInclude(plainCursors, "pointer");
    } finally {
      await browser.close();
      await server.close();
    }
  }, 60_000);
});
