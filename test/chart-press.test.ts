import path from "node:path";

import { assert, describe, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import { chromium, type Locator } from "playwright";
import { createServer } from "vite";

describe("Chart press", () => {
  it("emits the pressed row's index and x from a bar's band and a line point's stretch, and the pressed bar's series, with a pointer cursor only when pressable", async () => {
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
        page.locator(`[data-chart="${chart}"] svg > rect[fill="transparent"]`);

      const bars = columns("bars");
      await bars.nth(2).waitFor();
      assert.strictEqual(await bars.count(), 3, "one column per bar");
      assert.deepStrictEqual(
        await bars.evaluateAll((rects) =>
          rects.map((rect) => getComputedStyle(rect).cursor),
        ),
        ["pointer", "pointer", "pointer"],
      );
      const clickColumnTop = async (column: Locator) => {
        const box = await column.boundingBox();
        assert.isNotNull(box);
        if (box !== null)
          await page.mouse.click(box.x + box.width / 2, box.y + 2);
      };
      const barHits = (chart: string) =>
        page.locator(`[data-chart="${chart}"] g > rect[fill="transparent"]`);
      await barHits("bars").nth(1).click();
      await shows("bars:1:Boots:count");
      await clickColumnTop(bars.nth(0));
      await shows("bars:0:Coats:no series");

      const lines = columns("lines");
      assert.strictEqual(await lines.count(), 3, "one column per point");
      const last = await lines.nth(2).boundingBox();
      assert.isNotNull(last);
      if (last !== null) {
        const farFromDayFive = last.x + 4;
        await page.mouse.click(farFromDayFive, last.y + last.height / 2);
      }
      await shows("lines:2:5:no series");
      await lines.nth(0).click();
      await shows("lines:0:1:no series");

      const [, q2Coats, q1Boots] = await barHits("grouped").all();
      await q1Boots?.click();
      await shows("grouped:0:Q1:boots");
      await q2Coats?.click();
      await shows("grouped:1:Q2:coats");
      await clickColumnTop(columns("grouped").nth(0));
      await shows("grouped:0:Q1:no series");

      const [q1Base, , q1Top] = await barHits("stacked").all();
      const anchorId = () =>
        page
          .locator('[data-chart="stacked"] rect[id*="anchor"]')
          .getAttribute("id");
      await page.locator('[data-chart="stacked"]').scrollIntoViewIfNeeded();
      const q1Column = await columns("stacked").nth(0).boundingBox();
      assert.isNotNull(q1Column);
      if (q1Column !== null)
        await page.mouse.move(q1Column.x + q1Column.width / 2, q1Column.y + 2);
      const columnHover = await anchorId();
      await page.mouse.move(0, 0);
      await q1Top?.hover();
      assert.strictEqual(
        await anchorId(),
        columnHover,
        "a stacked bar hovers its column's point, as the column does",
      );
      await q1Top?.click();
      await shows("stacked:0:Q1:boots");
      await q1Base?.click();
      await shows("stacked:0:Q1:coats");

      await page.locator('[data-chart="combo"]').scrollIntoViewIfNeeded();
      const comboPieces = await Promise.all(
        (await barHits("combo").all()).map((piece) => piece.boundingBox()),
      );
      const [coatsLeft = null, coatsRight = null] = comboPieces;
      assert.isTrue(
        coatsLeft !== null &&
          coatsRight !== null &&
          coatsRight.y === coatsLeft.y &&
          coatsRight.height === coatsLeft.height,
        "the line's column cuts Q1's coats bar in two",
      );
      const comboTop = await columns("combo").nth(0).boundingBox();
      if (coatsRight !== null && comboTop !== null) {
        const nearRightEdge = coatsRight.x + coatsRight.width - 2;
        const comboAnchor = () =>
          page
            .locator('[data-chart="combo"] rect[id*="anchor"]')
            .getAttribute("id");
        await page.mouse.move(nearRightEdge, comboTop.y + 2);
        const aboveBar = await comboAnchor();
        await page.mouse.move(
          nearRightEdge,
          coatsRight.y + coatsRight.height / 2,
        );
        assert.strictEqual(
          await comboAnchor(),
          aboveBar,
          "inside a bar, the hover follows the column under the pointer",
        );
      }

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
