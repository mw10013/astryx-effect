import { assert, describe, it } from "@effect/vitest";
import type { Locator } from "playwright";
import sharp from "sharp";

import { clientPages } from "./browser.ts";

const newPage = clientPages("chart-gl");
const READY = 'canvas[data-webgl="ready"]';

const pixel = async (canvas: Locator, x: number, y: number) => {
  const { data, info } = await sharp(await canvas.screenshot())
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const offset =
    (Math.floor(y * info.height) * info.width + Math.floor(x * info.width)) *
    info.channels;
  return [...data.subarray(offset, offset + 3)];
};

describe("Chart WebGL", () => {
  it("paints dots, categorical cells and a rolling stream, with keyboard and pointer access to dots", async () => {
    const page = await newPage();
    await page.goto("/");
    page.setDefaultTimeout(6000);
    const canvases = page.locator(READY);
    await canvases.nth(3).waitFor();
    const dots = canvases.first();
    const heatmap = canvases.nth(2);
    const stream = canvases.nth(3);
    assert.deepEqual(await pixel(dots, 0.5, 0.5), [237, 33, 10]);
    assert.deepEqual(await pixel(heatmap, 0.25, 0.25), [240, 0, 0]);
    assert.deepEqual(await pixel(heatmap, 0.25, 0.75), [0, 0, 240]);
    assert.deepEqual(await pixel(stream, 0.75, 0.5), [255, 0, 255]);
    assert.notDeepEqual(await pixel(stream, 0.25, 0.5), [255, 0, 255]);
    await page.getByRole("button", { name: "Add sample" }).click();
    assert.deepEqual(await pixel(stream, 0.75, 0.35), [255, 0, 255]);

    await page
      .getByRole("table", { name: "Incidents data" })
      .getByRole("cell", { name: "API" })
      .first()
      .waitFor();
    const image = page.getByRole("img", { name: "Service load", exact: true });
    await page.keyboard.press("Tab");
    assert.isTrue(
      await image.evaluate((node) => node === document.activeElement),
    );
    await page.keyboard.press("ArrowRight");
    await page.getByRole("tooltip").filter({ hasText: "load" }).waitFor();
    assert.strictEqual(
      await image.locator("..").locator('[aria-live="polite"]').textContent(),
      "0, load 5",
    );
    await page.keyboard.press("Enter");
    assert.strictEqual(await page.locator("output").textContent(), "0");
    await page.keyboard.press("Escape");
    await page.getByRole("tooltip").waitFor({ state: "detached" });
    const box = await dots.boundingBox();
    assert.isNotNull(box);
    if (box === null) return;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page
      .getByRole("tooltip")
      .filter({ hasText: /^1\s*load\s*5$/u })
      .waitFor();
  });

  it("resizes at DPR 2, repaints CSS modes and themes, and restores the same canvas after loss", async () => {
    const page = await newPage({
      viewport: { width: 800, height: 600 },
      deviceScaleFactor: 2,
    });
    await page.goto("/");
    page.setDefaultTimeout(6000);
    const dots = page.locator("canvas").first();
    await page.locator(READY).nth(3).waitFor();
    const initial = await dots.elementHandle();
    assert.deepEqual(await pixel(dots, 0.5, 0.5), [237, 33, 10]);
    const checkWidth = (previous: string | null = null) =>
      page.waitForFunction((prior) => {
        const canvas = document.querySelector("canvas");
        return (
          canvas !== null &&
          canvas.getAttribute("width") !== prior &&
          canvas.width === Math.round(canvas.getBoundingClientRect().width * 2)
        );
      }, previous);
    await checkWidth();
    const before = await dots.getAttribute("width");
    await page.setViewportSize({ width: 390, height: 600 });
    await checkWidth(before);

    await page.evaluate(() => {
      document.documentElement.dataset.theme = "dark";
    });
    assert.deepEqual(await pixel(dots, 0.5, 0.5), [24, 180, 80]);
    await page.evaluate(() => {
      document.documentElement.dataset.astryxTheme = "alternate";
    });
    assert.deepEqual(await pixel(dots, 0.5, 0.5), [33, 89, 235]);

    const loss = await dots.evaluateHandle((node) =>
      node instanceof HTMLCanvasElement
        ? node.getContext("webgl")?.getExtension("WEBGL_lose_context")
        : null,
    );
    await loss.evaluate((extension) => {
      extension?.loseContext();
    });
    await page
      .getByText("load cannot be drawn because WebGL is unavailable.")
      .filter({ visible: true })
      .waitFor();
    await loss.evaluate((extension) => {
      extension?.restoreContext();
    });
    await loss.dispose();
    await page.locator(READY).nth(3).waitFor();
    assert.isTrue(
      await dots.evaluate((node, original) => node === original, initial),
    );
    assert.deepEqual(await pixel(dots, 0.5, 0.5), [33, 89, 235]);
  });

  it("loses every unmounted context across more mounts than Chromium can hold concurrently", async () => {
    const page = await newPage();
    await page.goto("/");
    page.setDefaultTimeout(6000);
    const toggle = page.getByRole("button", { name: "Toggle charts" });
    for (let count = 0; count < 6; count++) {
      await page.locator(READY).nth(3).waitFor();
      const contexts = await page.evaluateHandle(() =>
        Array.from(document.querySelectorAll("canvas"), (canvas) =>
          canvas.getContext("webgl"),
        ),
      );
      await toggle.click();
      await page.locator("#charts").waitFor({ state: "detached" });
      await page.waitForFunction(
        (contexts) =>
          contexts.every((context) => context?.isContextLost() === true),
        contexts,
      );
      await contexts.dispose();
      await toggle.click();
    }
    await page.locator(READY).nth(3).waitFor();
  });

  it("shows fallback text and accessible values when the browser has no WebGL", async () => {
    const page = await newPage();
    await page.addInitScript(() => {
      Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
        value: () => null,
      });
    });
    await page.goto("/");
    page.setDefaultTimeout(6000);
    await page
      .getByText("load cannot be drawn because WebGL is unavailable.")
      .first()
      .waitFor();
    await page
      .getByRole("table", { name: "Service load data" })
      .getByRole("cell", { name: "5", exact: true })
      .first()
      .waitFor();
    await page
      .getByText(
        "count cannot be drawn because WebGL is unavailable. 4 cells. Values range from 0 to 10.",
        { exact: true },
      )
      .waitFor();
  });

  it("summarizes a large chart in reading order when WebGL is unavailable", async () => {
    const page = await newPage();
    await page.addInitScript(() => {
      Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
        value: () => null,
      });
    });
    await page.goto("/?benchmark");
    const summary = page.getByText(
      "load cannot be drawn because WebGL is unavailable. 100,000 points. x: 0 to 99,999. load: 0 to 99.",
      { exact: true },
    );
    await summary.waitFor();
    assert.strictEqual(
      await summary.evaluate((node) => node.closest("svg")),
      null,
    );
    assert.strictEqual(await page.getByRole("table").count(), 0);
    assert.strictEqual(await page.getByRole("status").count(), 0);
  });

  it("targets a heatmap cell by both coordinates and steps through its cells by keyboard", async () => {
    const page = await newPage();
    await page.goto("/");
    const heatmap = page.locator(READY).nth(2);
    await heatmap.waitFor();
    const box = await heatmap.boundingBox();
    assert.isNotNull(box);
    if (box === null) return;
    const card = page.getByRole("tooltip");
    await page.mouse.move(box.x + box.width / 4, box.y + box.height * 0.75);
    await card.filter({ hasText: /Web, Mon\s*count\s*10/u }).waitFor();
    await heatmap.evaluate((canvas) => {
      const capture = canvas
        .closest("[role=img]")
        ?.querySelector("svg rect[fill=transparent]");
      const bounds = canvas.getBoundingClientRect();
      capture?.dispatchEvent(
        new PointerEvent("pointermove", {
          pointerType: "mouse",
          bubbles: true,
          clientX: bounds.x + bounds.width / 2 - 0.25,
          clientY: bounds.y + bounds.height / 4,
        }),
      );
    });
    await card.filter({ hasText: /API, Mon\s*count\s*0/u }).waitFor();
    await page.getByRole("img", { name: "Incidents" }).focus();
    await page.keyboard.press("Home");
    await card.filter({ hasText: /API, Mon\s*count\s*0/u }).waitFor();
    await page.keyboard.press("ArrowRight");
    await card.filter({ hasText: /API, Tue\s*count\s*10/u }).waitFor();
    await page.getByText("API, Tue, count 10", { exact: true }).waitFor();
  });

  it("waits for positive plot area before acquiring WebGL", async () => {
    const page = await newPage({ viewport: { width: 60, height: 700 } });
    await page.goto("/");
    await page
      .getByRole("img", { name: "Service load" })
      .waitFor({ state: "attached" });
    await page.evaluate(
      () =>
        new Promise((resolve) => {
          requestAnimationFrame(() => requestAnimationFrame(resolve));
        }),
    );
    assert.strictEqual(await page.locator("canvas").count(), 0);
    await page.setViewportSize({ width: 500, height: 700 });
    await page.locator(READY).nth(3).waitFor();
  });
});
