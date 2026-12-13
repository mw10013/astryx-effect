import path from "node:path";

import { assert, describe, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import { chromium, type Locator, type Page } from "playwright";
import { createServer } from "vite";

interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

const center = (box: Box) => ({
  x: box.x + box.width / 2,
  y: box.y + box.height / 2,
});

const settle = async <A>(
  page: Page,
  read: () => Promise<A>,
  isDone: (value: A) => boolean,
) => {
  let value = await read();
  for (let tries = 0; tries < 20 && !isDone(value); tries++) {
    await page.waitForTimeout(50);
    value = await read();
  }
  return value;
};

const boxOf = async (locator: Locator): Promise<Box> => {
  const box = await locator.boundingBox();
  assert.isNotNull(box, "no box");
  return box ?? { x: 0, y: 0, width: 0, height: 0 };
};

describe("Chart active point", () => {
  it("steps by keyboard with a focus ring, announces each step, picks dots in point mode and keeps row hover elsewhere", async () => {
    const server = await createServer({
      configFile: false,
      root: path.join(import.meta.dirname, "chart-active-point-client"),
      cacheDir: path.join(
        import.meta.dirname,
        "../node_modules/.vite/chart-active-point",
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
      const chart = (name: string) => page.locator(`[data-chart="${name}"]`);
      const card = (name: string) => chart(name).getByRole("tooltip");
      const popover = (name: string) => chart(name).locator("[popover]");
      const live = (name: string) =>
        chart(name).locator('[aria-live="polite"]').textContent();
      const shows = (name: string, text: RegExp) =>
        card(name).filter({ hasText: text }).waitFor();
      const hidden = (name: string) =>
        card(name).waitFor({ state: "detached" });
      const pressed = (text: string) =>
        page.waitForFunction(
          (expected) =>
            document.querySelector("output")?.textContent === expected,
          text,
        );
      const besideRight = (name: string, box: Box) =>
        settle(
          page,
          () => boxOf(popover(name)),
          (placed) => Math.abs(placed.x - (box.x + box.width + 8)) < 1,
        );

      await page.waitForFunction(() =>
        ["dots", "shrinking", "close"].every(
          (name) =>
            document.querySelectorAll(
              `[data-chart="${name}"] rect[fill="transparent"]`,
            ).length === 1,
        ),
      );

      await page.keyboard.press("Tab");
      const image = chart("lines").getByRole("img", { name: /^Chart of/u });
      assert.isTrue(
        await image.evaluate((node) => node === document.activeElement),
        "Tab focuses the chart",
      );
      const ring = await image.evaluate((node) => {
        const style = getComputedStyle(node);
        return { style: style.outlineStyle, width: style.outlineWidth };
      });
      assert.notStrictEqual(ring.style, "none", "a focus ring shows");
      assert.notStrictEqual(ring.width, "0px", "a focus ring shows");

      const anchor = chart("lines").locator('rect[id*="anchor"]');
      const region = await chart("lines")
        .locator('[aria-live="polite"]')
        .elementHandle();
      await page.keyboard.press("ArrowRight");
      await shows("lines", /^Jan\s*Revenue\s*12\s*Cost\s*5$/u);
      assert.strictEqual(await live("lines"), "Jan, Revenue 12, Cost 5");
      assert.strictEqual(
        await region?.evaluate(
          (node) =>
            `${node.getAttribute("aria-live") ?? ""}|${node.textContent}`,
        ),
        "polite|Jan, Revenue 12, Cost 5",
        "the first step fills the region already live, not a new node",
      );
      const jan = await boxOf(anchor);
      const janCard = await besideRight("lines", jan);
      assert.closeTo(janCard.x, jan.x + 8, 1, "the card sits right of Jan");
      await page.keyboard.press("ArrowRight");
      await shows("lines", /^Feb/u);
      assert.strictEqual(await live("lines"), "Feb, Revenue 19, Cost 9");
      const feb = await boxOf(anchor);
      assert.isAbove(feb.x, jan.x);
      const febCard = await besideRight("lines", feb);
      assert.closeTo(febCard.x, feb.x + 8, 1, "the card follows to Feb");
      await page.keyboard.press("ArrowLeft");
      await shows("lines", /^Jan/u);
      await page.keyboard.press("End");
      await shows("lines", /^Apr/u);
      assert.strictEqual(await live("lines"), "Apr, Revenue 23, Cost 6");
      await page.keyboard.press("Home");
      await shows("lines", /^Jan/u);
      await page.keyboard.press("Enter");
      await pressed("lines:0:Jan:no series");
      await page.keyboard.press("Escape");
      await hidden("lines");
      assert.strictEqual(await live("lines"), "");

      await page.keyboard.press("ArrowRight");
      await shows("lines", /^Jan/u);
      await page.keyboard.press("Tab");
      await hidden("lines");
      assert.isTrue(
        await chart("dots")
          .getByRole("img", { name: /^Chart of/u })
          .evaluate((node) => node === document.activeElement),
        "Tab moves on to the next chart",
      );

      const dots = chart("dots").locator('circle[opacity="0.8"]');
      const dotAt = async (series: number, index: number) =>
        center(await boxOf(dots.nth(series * 3 + index)));
      const hoverRing = chart("dots").locator('circle[stroke-width="2"]');
      const expectBesideDot = async (at: { x: number; y: number }) => {
        const placed = await settle(
          page,
          () => boxOf(popover("dots")),
          (box) =>
            Math.abs(box.x - (at.x + 5 + 8)) < 1 &&
            Math.abs(box.y + box.height / 2 - at.y) < 1,
        );
        assert.closeTo(placed.x, at.x + 5 + 8, 1, "right of the dot");
        assert.closeTo(
          placed.y + placed.height / 2,
          at.y,
          1,
          "centered on the dot",
        );
      };

      await page.keyboard.press("ArrowRight");
      await shows("dots", /^1\s*Alpha\s*2$/u);
      assert.strictEqual(await live("dots"), "1, Alpha 2");
      await expectBesideDot(await dotAt(0, 0));
      await page.keyboard.press("ArrowRight");
      await shows("dots", /^1\s*Beta\s*6$/u);
      await expectBesideDot(await dotAt(1, 0));
      await page.keyboard.press("ArrowRight");
      await shows("dots", /^2\s*Alpha\s*4$/u);
      await page.keyboard.press("Enter");
      await pressed("dots:1:2:a");
      await page.keyboard.press("End");
      await shows("dots", /^3\s*Beta\s*1$/u);
      await page.keyboard.press("Escape");
      await hidden("dots");

      const alpha = await dotAt(0, 1);
      const beta = await dotAt(1, 1);
      assert.isBelow(
        Math.hypot(beta.x - alpha.x, beta.y - alpha.y),
        24,
        "the two dots' reaches overlap",
      );
      await page.mouse.move(beta.x + 6, beta.y);
      await shows("dots", /^2\s*Beta\s*4\.3$/u);
      await expectBesideDot(beta);
      assert.strictEqual(await hoverRing.count(), 1, "one ring");
      const ringAt = center(await boxOf(hoverRing));
      assert.closeTo(ringAt.x, beta.x, 0.5);
      assert.closeTo(ringAt.y, beta.y, 0.5);
      assert.strictEqual(
        await chart("dots").locator("line[class]").count(),
        0,
        "no crosshair",
      );
      assert.strictEqual(await live("dots"), "", "a hover is not announced");

      const nearerAlpha = {
        x: alpha.x + (beta.x - alpha.x) * 0.4,
        y: alpha.y + (beta.y - alpha.y) * 0.4,
      };
      await page.mouse.move(nearerAlpha.x, nearerAlpha.y);
      await shows("dots", /^2\s*Alpha\s*4$/u);
      await page.mouse.move(
        nearerAlpha.x + 0.3 * (beta.x - alpha.x),
        nearerAlpha.y + 0.3 * (beta.y - alpha.y),
      );
      await shows("dots", /^2\s*Beta\s*4\.3$/u);
      await page.mouse.move(alpha.x + 40, alpha.y + 40);
      await hidden("dots");
      await page.mouse.move(beta.x, beta.y);
      await page.keyboard.press("Enter");
      await pressed("dots:1:2:b");
      await page.mouse.click(alpha.x + 40, alpha.y + 40);
      await pressed("dots:1:2:no series");
      await page.mouse.click(beta.x + 4, beta.y);
      await pressed("dots:1:2:b");

      const columns = (name: string) =>
        chart(name).locator('svg > rect[fill="transparent"]');
      await columns("lines").nth(1).hover();
      await shows("lines", /^Feb\s*Revenue\s*19\s*Cost\s*9$/u);
      assert.strictEqual(await live("lines"), "", "a hover is not announced");
      await chart("grouped").scrollIntoViewIfNeeded();
      await columns("grouped").nth(0).hover();
      await shows("grouped", /^Q1\s*coats\s*4\s*boots\s*6$/u);
      assert.strictEqual(
        await chart("grouped").locator('rect[fill="currentColor"]').count(),
        1,
        "the hovered band is shaded",
      );

      await chart("shrinking").scrollIntoViewIfNeeded();
      await chart("shrinking").locator("svg[tabindex]").focus();
      await page.keyboard.press("End");
      await shows("shrinking", /^4\s*5$/u);
      const before = await page.locator("output").textContent();
      await page
        .getByRole("button", { name: "Cut data" })
        .evaluate((button: HTMLButtonElement) => {
          button.click();
        });
      await hidden("shrinking");
      await page.keyboard.press("Enter");
      await page.waitForTimeout(200);
      assert.strictEqual(
        await page.locator("output").textContent(),
        before,
        "Enter presses no point once the data drops it",
      );
      await page.keyboard.press("ArrowLeft");
      await shows("shrinking", /^2\s*4$/u);
      const restore = () =>
        page
          .getByRole("button", { name: "Restore data" })
          .evaluate((button: HTMLButtonElement) => {
            button.click();
          });
      await restore();
      await page.keyboard.press("End");
      await shows("shrinking", /^4\s*5$/u);
      await page
        .getByRole("button", { name: "Cut data" })
        .evaluate((button: HTMLButtonElement) => {
          button.click();
        });
      await hidden("shrinking");
      await page.keyboard.press("Escape");
      await restore();
      await page.waitForTimeout(200);
      assert.strictEqual(
        await card("shrinking").count(),
        0,
        "Escape clears a point the data dropped, so it stays gone",
      );

      await page.keyboard.press("Home");
      await shows("shrinking", /^1\s*2$/u);
      const stepped = await live("shrinking");
      await page
        .getByRole("button", { name: "Bump data" })
        .evaluate((button: HTMLButtonElement) => {
          button.click();
        });
      await shows("shrinking", /^1\s*3$/u);
      assert.strictEqual(
        await live("shrinking"),
        stepped,
        "a data change under a keyboard point is not announced",
      );

      await chart("dots").scrollIntoViewIfNeeded();
      const dragFrom = await dotAt(0, 0);
      const dragTo = await dotAt(0, 2);
      const beforeDrag = await page.locator("output").textContent();
      await page.mouse.move(dragFrom.x, dragFrom.y);
      await page.mouse.down();
      await page.mouse.move(dragTo.x, dragTo.y, { steps: 5 });
      await page.mouse.up();
      await page.waitForTimeout(200);
      assert.strictEqual(
        await page.locator("output").textContent(),
        beforeDrag,
        "a drag from one dot to another presses neither",
      );
      await page.mouse.click(dragTo.x, dragTo.y);
      await pressed("dots:2:3:a");

      const edgeDot = dots.nth(0);
      const edge = center(await boxOf(edgeDot));
      const reach = Number(await edgeDot.getAttribute("r")) + 8;
      const inside = { x: edge.x - 8.4, y: edge.y - 8.4 };
      assert.isBelow(Math.hypot(edge.x - inside.x, edge.y - inside.y), reach);
      assert.isAbove(
        Math.hypot(
          edge.x - Math.floor(inside.x),
          edge.y - Math.floor(inside.y),
        ),
        reach,
        "the click's whole pixels fall outside the reach",
      );
      await page.mouse.click(edge.x, edge.y + reach + 20);
      await pressed("dots:0:1:no series");
      await page.mouse.click(inside.x, inside.y);
      await pressed("dots:0:1:a");
      await chart("dots")
        .locator('svg > rect[fill="transparent"]')
        .evaluate((rect: SVGRectElement) => {
          rect.dispatchEvent(
            new MouseEvent("click", { bubbles: true, clientX: 0, clientY: 0 }),
          );
        });
      await pressed("dots:0:1:no series");

      assert.strictEqual(
        await chart("empty").locator("svg[tabindex]").count(),
        0,
        "a chart with no points is no Tab stop",
      );

      const closeDot = async (on: Page, nth: number) =>
        center(
          await boxOf(
            on.locator('[data-chart="close"] circle[opacity="0.8"]').nth(nth),
          ),
        );
      const closeCard = (on: Page, text: RegExp) =>
        on
          .locator('[data-chart="close"]')
          .getByRole("tooltip")
          .filter({ hasText: text })
          .waitFor();
      const ROW = /^1\.1\s*7$/u;

      await chart("close").scrollIntoViewIfNeeded();
      const first = await closeDot(page, 0);
      const second = await closeDot(page, 1);
      assert.isBelow(second.x - (first.x + 9), 9, "nearer the second's x");
      const cdp = await page.context().newCDPSession(page);
      const pen = (
        type: "mouseMoved" | "mousePressed" | "mouseReleased",
        buttons: number,
      ) =>
        cdp.send("Input.dispatchMouseEvent", {
          type,
          x: first.x + 9,
          y: first.y,
          pointerType: "pen",
          buttons,
          button: type === "mouseMoved" ? "none" : "left",
          clickCount: type === "mouseMoved" ? 0 : 1,
          force: buttons === 0 ? 0 : 0.5,
        });
      await pen("mouseMoved", 0);
      await closeCard(page, /^1\s*2$/u);
      await pen("mousePressed", 1);
      await closeCard(page, ROW);
      await pen("mouseReleased", 0);
      await pressed("close:1:1.1:no series");

      const touch = await (
        await browser.newContext({ hasTouch: true })
      ).newPage();
      await touch.goto(server.resolvedUrls?.local[0] ?? "");
      await touch.locator('[data-chart="close"]').scrollIntoViewIfNeeded();
      await touch.waitForFunction(
        () =>
          document.querySelectorAll(
            '[data-chart="close"] rect[fill="transparent"]',
          ).length === 1,
      );
      const at = await closeDot(touch, 0);
      const touchCdp = await touch.context().newCDPSession(touch);
      const touchAt = (type: "touchStart" | "touchEnd", x: number) =>
        touchCdp.send("Input.dispatchTouchEvent", {
          type,
          touchPoints: type === "touchEnd" ? [] : [{ x, y: at.y }],
        });
      const touchPressed = (text: string) =>
        touch.waitForFunction(
          (expected) =>
            document.querySelector("output")?.textContent === expected,
          text,
        );
      await touchAt("touchStart", at.x + 9);
      await closeCard(touch, ROW);
      await touchAt("touchEnd", at.x + 9);
      await touchPressed("close:1:1.1:no series");
      await touchAt("touchStart", at.x - 9);
      await touchAt("touchEnd", at.x - 9);
      await touchPressed("close:0:1:no series");
      await touchAt("touchStart", at.x + 9);
      await touchAt("touchEnd", at.x + 9);
      await touchPressed("close:1:1.1:no series");
    } finally {
      await browser.close();
      await server.close();
    }
  }, 60_000);
});
