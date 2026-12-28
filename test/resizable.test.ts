import { assert, describe, it } from "@effect/vitest";
import type { Page } from "playwright";

import { clientPages } from "./browser.ts";

const newPage = clientPages("resizable");

const open = async (query: string) => {
  const page = await newPage({ viewport: { width: 1000, height: 600 } });
  page.setDefaultTimeout(10_000);
  await page.goto(`/?${query}`);
  await handleOf(page).waitFor();
  return page;
};
const handleOf = (page: Page) =>
  page.getByRole("separator", { name: "Resize details" });
const panelWidth = (page: Page) =>
  page
    .locator(".astryx-layout-panel")
    .evaluate((panel) => panel.getBoundingClientRect().width);
const waitForWidth = (page: Page, width: number) =>
  page.waitForFunction((expected) => {
    const panel = document.querySelector(".astryx-layout-panel");
    return panel?.getBoundingClientRect().width === expected;
  }, width);
const press = async (page: Page, key: string, width: number) => {
  await page.keyboard.press(key);
  await waitForWidth(page, width);
};
/** Presses the handle and moves the pointer by `delta`, resting at the end. */
const dragBy = async (page: Page, delta: number) => {
  const box = await handleOf(page).boundingBox();
  const x = (box?.x ?? 0) + (box?.width ?? 0) / 2;
  await page.mouse.move(x, 300);
  await page.mouse.down();
  await page.mouse.move(x + delta, 300, { steps: 5 });
  await page.waitForTimeout(80);
};
const log = (page: Page) => page.locator("output").textContent();

describe("Resizable in a LayoutPanel", () => {
  it("resizes an end panel by the keys, within its bounds", async () => {
    const page = await open("region=end");
    const handle = handleOf(page);
    assert.strictEqual(await panelWidth(page), 300);
    assert.deepStrictEqual(
      await handle.evaluate((el) =>
        [
          "aria-orientation",
          "aria-valuenow",
          "aria-valuemin",
          "aria-valuemax",
        ].map((name) => el.getAttribute(name)),
      ),
      ["vertical", "300", "200", "500"],
    );
    await handle.focus();
    await press(page, "ArrowLeft", 310);
    await press(page, "ArrowRight", 300);
    await press(page, "Shift+ArrowLeft", 350);
    await press(page, "End", 500);
    assert.strictEqual(await handle.getAttribute("aria-valuenow"), "500");
    await press(page, "Home", 200);
    // At its minimum the arrow asks for nothing.
    await page.keyboard.press("ArrowRight");
    assert.strictEqual(
      await log(page),
      "committed=310;committed=300;committed=350;committed=500;committed=200;",
    );
  }, 60_000);

  it("cancels the default of its own keys only", async () => {
    const page = await open("region=end");
    await handleOf(page).focus();
    const cancelled = await handleOf(page).evaluate((handle) => {
      const isCancelled = (init: KeyboardEventInit) =>
        !handle.dispatchEvent(
          new KeyboardEvent("keydown", {
            ...init,
            bubbles: true,
            cancelable: true,
          }),
        );
      return [
        isCancelled({ key: "ArrowLeft" }),
        isCancelled({ key: "Home" }),
        isCancelled({ key: "ArrowLeft", altKey: true }),
        isCancelled({ key: "Home", shiftKey: true }),
        isCancelled({ key: "Tab" }),
        // The region isn't collapsible.
        isCancelled({ key: "Enter" }),
      ];
    });
    assert.deepStrictEqual(cancelled, [true, true, false, false, false, false]);
  }, 60_000);

  it("follows a drag, over an iframe and past the bounds, and commits once", async () => {
    const page = await open("region=end");
    await dragBy(page, -400);
    await waitForWidth(page, 500);
    assert.strictEqual(await handleOf(page).getAttribute("data-resizing"), "");
    assert.strictEqual(
      await page.evaluate(() => document.body.style.cursor),
      "col-resize",
    );
    assert.strictEqual(await log(page), "");
    await page.mouse.up();
    await page.waitForFunction(
      () => document.querySelector("output")?.textContent !== "",
    );
    assert.strictEqual(await log(page), "committed=500;");
    assert.isNull(await handleOf(page).getAttribute("data-resizing"));
    assert.strictEqual(
      await page.evaluate(() => document.body.style.cursor),
      "",
    );
  }, 60_000);

  it("grows a start panel the other way, and swaps both under RTL", async () => {
    const start = await open("region=end&start");
    await handleOf(start).focus();
    await press(start, "ArrowRight", 310);
    await dragBy(start, 40);
    await waitForWidth(start, 350);
    await start.mouse.up();

    const rtl = await open("region=end&start&rtl");
    await handleOf(rtl).focus();
    await press(rtl, "ArrowLeft", 310);
    await dragBy(rtl, -40);
    await waitForWidth(rtl, 350);
    await rtl.mouse.up();
  }, 60_000);

  it("collapses and expands by Enter and a double-click, to the size it had", async () => {
    const page = await open("region=collapsible");
    const handle = handleOf(page);
    await handle.focus();
    await press(page, "ArrowLeft", 310);
    await press(page, "Enter", 0);
    assert.strictEqual(
      await handle.getAttribute("aria-valuetext"),
      "Collapsed",
    );
    assert.strictEqual(await handle.getAttribute("aria-valuenow"), "200");
    assert.strictEqual(
      await page.getByRole("complementary").count(),
      0,
      "a collapsed panel is hidden",
    );
    await press(page, "Enter", 310);
    const box = await handle.boundingBox();
    await page.mouse.dblclick(box?.x ?? 0, 300);
    await waitForWidth(page, 0);
    await handle.focus();
    // The arrow that grows it opens it a step above its minimum.
    await press(page, "ArrowLeft", 210);
  }, 60_000);

  it("collapses when let go below its threshold or flicked, and drags open", async () => {
    const page = await open("region=collapsible");
    await dragBy(page, 180);
    // Under the minimum it stays there until the release decides.
    await waitForWidth(page, 200);
    await page.mouse.up();
    await page.waitForFunction(
      () => document.querySelector("output")?.textContent !== "",
    );
    assert.strictEqual(await log(page), "committed=200;");

    await dragBy(page, 190);
    await page.mouse.up();
    await waitForWidth(page, 0);
    await dragBy(page, -260);
    await waitForWidth(page, 260);
    await page.mouse.up();
    await page.waitForFunction(() =>
      document.querySelector("output")?.textContent.endsWith("committed=260;"),
    );

    const box = await handleOf(page).boundingBox();
    const x = box?.x ?? 0;
    await page.mouse.move(x, 300);
    await page.mouse.down();
    await page.mouse.move(x + 60, 300, { steps: 3 });
    await page.mouse.up();
    await waitForWidth(page, 0);
    // It goes back to the size before the flick, not the one it reached.
    await handleOf(page).focus();
    await press(page, "Enter", 260);
  }, 60_000);

  it("moves focus to the handle when its panel collapses around it", async () => {
    const page = await open("region=collapsible");
    await page.getByRole("button", { name: "Collapse" }).click();
    await waitForWidth(page, 0);
    await page.waitForFunction(
      () => document.activeElement?.getAttribute("role") === "separator",
    );
  }, 60_000);

  it("leaves focus alone when the panel collapses after focus left it", async () => {
    const page = await open("region=collapsible");
    const collapse = page.getByRole("button", { name: "Collapse" });
    await collapse.focus();
    await page.mouse.click(300, 500);
    assert.strictEqual(
      await page.evaluate(() => document.activeElement?.localName),
      "body",
    );
    await collapse.evaluate((button: HTMLElement) => {
      button.click();
    });
    await waitForWidth(page, 0);
    await page.waitForTimeout(100);
    assert.strictEqual(
      await page.evaluate(() => document.activeElement?.localName),
      "body",
    );
  }, 60_000);

  it("gives the page its cursor back after two drags at once", async () => {
    const page = await open("region=end&two");
    const cdp = await page.context().newCDPSession(page);
    const points = await Promise.all(
      ["Resize folders", "Resize details"].map(async (name, id) => {
        const box = await page.getByRole("separator", { name }).boundingBox();
        return { x: box?.x ?? 0, y: 200, id };
      }),
    );
    const touch = (type: "touchStart" | "touchEnd", touchPoints = points) =>
      cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
    const held = () =>
      page.evaluate(() => [
        document.body.style.cursor,
        document.body.style.userSelect,
      ]);
    await touch("touchStart", points.slice(0, 1));
    await touch("touchStart");
    await page.waitForFunction(
      () => document.querySelectorAll("[data-resizing]").length === 2,
    );
    // A `touchEnd` lifts the points it lists: the first one touched.
    await touch("touchEnd", points.slice(0, 1));
    await page.waitForFunction(
      () =>
        [...document.querySelectorAll("[data-resizing]")]
          .map((handle) => handle.getAttribute("aria-label"))
          .join(",") === "Resize details",
    );
    assert.deepStrictEqual(await held(), ["col-resize", "none"]);
    await touch("touchEnd", points.slice(1));
    await page.waitForFunction(
      () => document.querySelector("[data-resizing]") === null,
    );
    assert.deepStrictEqual(await held(), ["", ""]);
  }, 60_000);

  it("keeps a percentage size between its own floor and ceiling", async () => {
    const page = await open("region=clamped");
    await waitForWidth(page, 400);
    await page.setViewportSize({ width: 600, height: 600 });
    await waitForWidth(page, 300);
    await page.setViewportSize({ width: 380, height: 600 });
    await waitForWidth(page, 200);
  }, 60_000);

  it("rests only on its snaps", async () => {
    const page = await open("region=snaps");
    await handleOf(page).focus();
    await press(page, "ArrowLeft", 300);
    await press(page, "Home", 200);
    await press(page, "Shift+ArrowLeft", 400);
    await dragBy(page, 60);
    await waitForWidth(page, 300);
    await page.mouse.up();
  }, 60_000);

  it("keeps a percentage of the container until the first resize", async () => {
    const page = await open("region=percent");
    const handle = handleOf(page);
    await waitForWidth(page, 500);
    await page.waitForFunction(
      () =>
        document
          .querySelector("[role=separator]")
          ?.getAttribute("aria-valuemax") === "750",
    );
    await page.setViewportSize({ width: 800, height: 600 });
    await waitForWidth(page, 400);
    await page.setViewportSize({ width: 600, height: 600 });
    await waitForWidth(page, 320);
    await page.waitForFunction(
      () =>
        document
          .querySelector("[role=separator]")
          ?.getAttribute("aria-valuenow") === "320",
    );
    await handle.focus();
    await press(page, "ArrowLeft", 330);
    await page.setViewportSize({ width: 1000, height: 600 });
    await page.waitForFunction(
      () =>
        document
          .querySelector("[role=separator]")
          ?.getAttribute("aria-valuemax") === "750",
    );
    assert.strictEqual(await panelWidth(page), 330);
  }, 60_000);

  it("reports the viewport as an unbounded region's maximum", async () => {
    const page = await open("region=viewport");
    await waitForWidth(page, 500);
    await page.waitForFunction(
      () =>
        document
          .querySelector("[role=separator]")
          ?.getAttribute("aria-valuemax") === "1000",
    );
  }, 60_000);

  // The parity harness focuses no separator.
  it("shows a hidden pill and the focus ring on keyboard focus", async () => {
    const page = await open("region=end&hidden");
    const opacity = (expected: string) =>
      page.waitForFunction((value) => {
        const element = document.querySelector(".astryx-resize-handle-pill");
        return element !== null && getComputedStyle(element).opacity === value;
      }, expected);
    await opacity("0");
    await page.getByRole("button", { name: "Disable" }).focus();
    // Through the iframe to the handle.
    for (let step = 0; step < 3; step += 1) {
      await page.keyboard.press("Tab");
      if (await handleOf(page).evaluate((el) => el === document.activeElement))
        break;
    }
    await opacity("1");
    assert.strictEqual(
      await handleOf(page).evaluate((el) => getComputedStyle(el).outlineStyle),
      "solid",
    );
  }, 60_000);

  it("ignores the user while disabled, and keeps its tab stop", async () => {
    const page = await open("region=end");
    await page.getByRole("button", { name: "Disable" }).click();
    const handle = handleOf(page);
    await page.waitForFunction(
      () =>
        document
          .querySelector("[role=separator]")
          ?.getAttribute("aria-disabled") === "true",
    );
    await handle.focus();
    await page.keyboard.press("ArrowLeft");
    await dragBy(page, -50);
    await page.mouse.up();
    assert.strictEqual(await panelWidth(page), 300);
    assert.strictEqual(await handle.getAttribute("tabindex"), "0");
  }, 60_000);
});
