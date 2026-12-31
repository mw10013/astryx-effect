import { assert, describe, it } from "@effect/vitest";
import type { Locator, Page } from "playwright";

import { clientPages } from "./browser.ts";

const newPage = clientPages("table-page-props");

const open = async (options?: Parameters<typeof newPage>[0]) => {
  const page = await newPage(options);
  await page.goto("/");
  await page.locator("output").waitFor();
  return page;
};

const outputHas = (page: Page, text: string) =>
  page.locator("output", { hasText: text }).waitFor({ timeout: 2000 });

const isFocused = (element: Locator) =>
  element.evaluate((node) => node === document.activeElement);

const waitFocused = async (page: Page, element: Locator) => {
  await page.waitForFunction(
    (node) => node === document.activeElement,
    await element.elementHandle(),
    { timeout: 2000 },
  );
};

const centerOf = async (element: Locator) => {
  const box = await element.boundingBox();
  if (box === null) throw new Error("not drawn");
  return { x: box.x + box.width / 2, y: box.y + box.height / 2, box };
};

describe("Selector hasClear", () => {
  it("clears by press and by key, returns focus, and leaves the list closed", async () => {
    const page = await open();
    const trigger = page.getByRole("combobox", { name: "Tag" });
    const clear = page.getByRole("button", { name: "Clear Tag" });
    await clear.click();
    await outputHas(page, "tag=null");
    await waitFocused(page, trigger);
    assert.strictEqual(await clear.count(), 0);
    assert.strictEqual(await page.getByRole("listbox").count(), 0);

    await page.keyboard.press("Enter");
    await page.getByRole("option", { name: "New arrival" }).click();
    await outputHas(page, "tag=new");
    await waitFocused(page, trigger);
    await page.keyboard.press("Tab");
    assert.isTrue(await isFocused(clear));
    await page.keyboard.press("Enter");
    await outputHas(page, "tag=null");
    await waitFocused(page, trigger);
  }, 60_000);
});

describe("Selector hasClear by key", () => {
  it("clears on Delete and Backspace from the closed trigger only", async () => {
    const page = await open();
    const trigger = page.getByRole("combobox", { name: "Tag" });
    const listbox = page.getByRole("listbox");
    for (const key of ["Delete", "Backspace"]) {
      await trigger.focus();
      await page.keyboard.press("Enter");
      await page.getByRole("option", { name: "New arrival" }).click();
      await outputHas(page, "tag=new");
      await waitFocused(page, trigger);

      await page.keyboard.press("Enter");
      await listbox.waitFor();
      await page.keyboard.press(key);
      await page.keyboard.press("Escape");
      await listbox.waitFor({ state: "hidden" });
      await waitFocused(page, trigger);
      await outputHas(page, "tag=new");

      await page.keyboard.press(key);
      await outputHas(page, "tag=null");
      assert.isTrue(await isFocused(trigger));
      assert.strictEqual(await listbox.count(), 0);
    }
  }, 60_000);
});

describe("NumberInput hasClear", () => {
  it("clears a typed value and focuses the input", async () => {
    const page = await open();
    const input = page.getByRole("textbox", { name: "Seats" });
    const clear = page.getByRole("button", { name: "Clear Seats" });
    await input.fill("7");
    await clear.click();
    await outputHas(page, "seats=null");
    await waitFocused(page, input);
    assert.strictEqual(await input.inputValue(), "");
    assert.strictEqual(await clear.count(), 0);
    await page.keyboard.type("5");
    await outputHas(page, "seats=5");
  }, 60_000);
});

describe("Tokenizer endContent", () => {
  it("takes its own presses, with the text clear of it", async () => {
    const page = await open();
    const input = page.getByRole("combobox", { name: "To" });
    const cc = page.getByRole("button", { name: "Cc" });
    await cc.click();
    await outputHas(page, "cc=1");
    await page.waitForTimeout(200);
    assert.strictEqual(await page.getByRole("listbox").count(), 0);
    const end = await input.evaluate((node) => {
      const { right } = node.getBoundingClientRect();
      return (
        right - Number(getComputedStyle(node).paddingRight.replace("px", ""))
      );
    });
    assert.isAtMost(end, (await centerOf(cc)).box.x);
    await cc.focus();
    await page.keyboard.press("Enter");
    await outputHas(page, "cc=2");
  }, 60_000);
});

/** Taps as WebKit does, whose `click` is a plain `MouseEvent`. */
const tapWithMouseClick = (element: Locator) =>
  element.evaluate((node) => {
    const init = { bubbles: true, cancelable: true, composed: true };
    const pointer = { ...init, pointerId: 7, pointerType: "touch" };
    node.dispatchEvent(new PointerEvent("pointerdown", pointer));
    node.dispatchEvent(new PointerEvent("pointerup", pointer));
    node.dispatchEvent(new MouseEvent("click", { ...init, detail: 1 }));
  });

describe("Tooltip touchTrigger", () => {
  it("opens on a tap whose click has no pointer type", async () => {
    const page = await open({ hasTouch: true });
    const tooltip = page.locator(".astryx-tooltip", {
      hasText: "Median of 12 runs",
    });
    await tapWithMouseClick(page.getByRole("button", { name: "Speed" }));
    await tooltip.waitFor({ timeout: 2000 });
  }, 60_000);

  it("opens on a tap, and closes on the next and on a tap elsewhere", async () => {
    const page = await open({ hasTouch: true });
    const trigger = page.getByRole("button", { name: "Speed" });
    const tooltip = page.locator(".astryx-tooltip", {
      hasText: "Median of 12 runs",
    });
    await trigger.tap();
    await tooltip.waitFor();
    await page.waitForTimeout(300);
    assert.isTrue(await tooltip.isVisible());
    await trigger.tap();
    await tooltip.waitFor({ state: "hidden" });
    await trigger.tap();
    await tooltip.waitFor();
    await page.locator("output").tap();
    await tooltip.waitFor({ state: "hidden" });
  }, 60_000);
});

describe("Heading hasTruncateTooltip", () => {
  const tooltipOf = (page: Page) =>
    page.locator(".astryx-tooltip", { hasText: "A subject far too long" });

  it("shows a cut heading's text on hover, closes on Escape, and keeps the heading's name", async () => {
    const page = await open();
    const long = page.locator("h2").first();
    await long.hover();
    await tooltipOf(page).waitFor();
    assert.strictEqual(
      await page
        .getByRole("heading", {
          name: "A subject far too long to fit two lines of this box",
          exact: true,
        })
        .count(),
      1,
    );
    await page.keyboard.press("Escape");
    await tooltipOf(page).waitFor({ state: "hidden" });

    await page.locator("h2").nth(1).hover();
    await page.waitForTimeout(900);
    assert.strictEqual(await page.locator("h2 .astryx-tooltip").count(), 0);

    await long.hover();
    await tooltipOf(page).waitFor();
    await page.mouse.move(0, 0);
    await tooltipOf(page).waitFor({ state: "hidden" });
  }, 60_000);

  it("opens on a tap whose click has no pointer type", async () => {
    const page = await open({ hasTouch: true });
    await tapWithMouseClick(page.locator("h2").first());
    await tooltipOf(page).waitFor({ timeout: 2000 });
  }, 60_000);

  it("opens on a tap and closes on the next", async () => {
    const page = await open({ hasTouch: true });
    const long = page.locator("h2").first();
    await long.tap();
    await tooltipOf(page).waitFor();
    await long.tap();
    await tooltipOf(page).waitFor({ state: "hidden" });
    await page.waitForTimeout(200);
    assert.strictEqual(await tooltipOf(page).count(), 0);
  }, 60_000);
});

describe("DropdownMenu button", () => {
  it("opens from its built-in trigger and returns focus to it", async () => {
    const page = await open();
    const trigger = page.getByRole("button", { name: "View" });
    assert.strictEqual(await trigger.getAttribute("aria-haspopup"), "menu");
    await trigger.focus();
    await page.keyboard.press("Enter");
    await page.getByRole("menuitem", { name: "All" }).waitFor();
    await page.keyboard.press("Escape");
    await page.getByRole("menu").waitFor({ state: "hidden" });
    await waitFocused(page, trigger);
  }, 60_000);
});

describe("Lightbox hasZoom", () => {
  const openPhotos = async (options?: Parameters<typeof newPage>[0]) => {
    const page = await open(options);
    await page.getByRole("button", { name: "Photos" }).click();
    const image = page.getByRole("dialog").getByRole("img");
    await image.waitFor();
    const zoom = page.getByRole("button", { name: "Zoom" });
    const scaleIs = async (scale: number) =>
      page.waitForFunction(
        ([node, expected]) =>
          Math.abs(
            (node as HTMLElement).getBoundingClientRect().width /
              (node as HTMLElement).offsetWidth -
              expected,
          ) < 0.01,
        [await image.elementHandle(), scale] as const,
        { timeout: 3000 },
      );
    await scaleIs(1);
    return { page, image, zoom, scaleIs };
  };

  it("zooms and pans by key, then pages, with focus kept on Zoom", async () => {
    const { page, image, zoom, scaleIs } = await openPhotos();
    await zoom.focus();
    await page.keyboard.press("Enter");
    await scaleIs(2);
    assert.strictEqual(await zoom.getAttribute("aria-pressed"), "true");
    await page.getByText("Zoomed in, use arrow keys to pan").waitFor({
      state: "attached",
    });
    await page.waitForTimeout(600);
    const before = await centerOf(image);
    await page.keyboard.press("ArrowRight");
    await page.waitForTimeout(600);
    const after = await centerOf(image);
    assert.closeTo(after.x - before.x, -50, 1);
    assert.strictEqual(await page.getByRole("dialog").count(), 1);
    assert.isTrue(await isFocused(zoom));

    await page.keyboard.press("0");
    await scaleIs(1);
    await page.keyboard.press("ArrowRight");
    await page.getByRole("dialog", { name: "olive" }).waitFor();
    assert.isTrue(await isFocused(zoom));
    await page.waitForTimeout(500);
    await page.keyboard.press("+");
    await scaleIs(2);
    await page.keyboard.press("-");
    await scaleIs(1);
  }, 60_000);

  it("zooms at a double-click, pans by a drag to the edge, and starts the next photo fitted", async () => {
    const { page, image, zoom, scaleIs } = await openPhotos();
    const { box } = await centerOf(image);
    const point = { x: box.x + box.width / 4, y: box.y + box.height / 4 };
    await page.mouse.dblclick(point.x, point.y);
    await scaleIs(2);
    await page.waitForTimeout(600);
    const zoomed = (await centerOf(image)).box;
    assert.closeTo((point.x - zoomed.x) / zoomed.width, 0.25, 0.01);

    await page.mouse.move(600, 300);
    await page.mouse.down();
    await page.mouse.move(500, 300, { steps: 4 });
    await page.mouse.up();
    const dragged = (await centerOf(image)).box;
    assert.closeTo(dragged.x - zoomed.x, -100, 1);
    await page.mouse.down();
    await page.mouse.move(5000, 300, { steps: 4 });
    await page.mouse.up();
    assert.closeTo((await centerOf(image)).box.x, 0, 1);
    assert.strictEqual(await zoom.getAttribute("aria-pressed"), "true");
    assert.strictEqual(await page.getByRole("dialog").count(), 1);

    await page.getByRole("button", { name: "Next" }).click();
    await page.getByRole("dialog", { name: "olive" }).waitFor();
    assert.strictEqual(await zoom.getAttribute("aria-pressed"), "false");
  }, 60_000);

  it("zooms by a pinch on a touch screen and by a ctrl-wheel", async () => {
    const { page, image, scaleIs } = await openPhotos({ hasTouch: true });
    const { x, y } = await centerOf(image);
    const client = await page.context().newCDPSession(page);
    const touch = (type: string, gap: number) =>
      client.send("Input.dispatchTouchEvent", {
        type: type as "touchStart",
        touchPoints:
          type === "touchEnd"
            ? []
            : [
                { x: x - gap, y, id: 1 },
                { x: x + gap, y, id: 2 },
              ],
      });
    await touch("touchStart", 50);
    for (const gap of [70, 90, 110, 130, 150]) await touch("touchMove", gap);
    await touch("touchEnd", 0);
    await scaleIs(3);

    await page.mouse.move(x, y);
    await page.keyboard.down("Control");
    await page.mouse.wheel(0, 1000);
    await page.keyboard.up("Control");
    await scaleIs(1);
    assert.strictEqual(await page.getByRole("dialog").count(), 1);
  }, 60_000);

  it("zooms by a double tap to fill, and back", async () => {
    const { page, image, scaleIs } = await openPhotos({ hasTouch: true });
    const { x, y } = await centerOf(image);
    const doubleTap = async () => {
      await page.touchscreen.tap(x, y);
      await page.touchscreen.tap(x, y);
    };
    await doubleTap();
    await scaleIs(2);
    await page.waitForTimeout(500);
    await doubleTap();
    await scaleIs(1);
  }, 60_000);
});
