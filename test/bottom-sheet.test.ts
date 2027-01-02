import { assert, describe, it } from "@effect/vitest";
import { firefox, type Locator, type Page } from "playwright";

import { clientPages, overlapTests } from "./browser.ts";

overlapTests();
const newPage = clientPages("bottom-sheet");
const newFirefoxPage = clientPages("bottom-sheet", firefox);

const HEIGHT = 800;

describe("BottomSheet", () => {
  const open = async (name: string, options = {}, pages = newPage) => {
    const page = await pages({
      viewport: { width: 400, height: HEIGHT },
      ...options,
    });
    page.setDefaultTimeout(10_000);
    await page.goto("/");
    await page.getByRole("button", { name: `Open ${name}` }).click();
    const sheet = page.getByRole("dialog", { name, exact: true });
    await sheet.waitFor();
    await settled(sheet);
    return { page, sheet };
  };

  const settled = (sheet: Locator) =>
    sheet.evaluate(async (node) => {
      const frame = () =>
        new Promise((resolve) => {
          requestAnimationFrame(resolve);
        });
      await frame();
      await frame();
      await Promise.allSettled(
        node.getAnimations().map((animation) => animation.finished),
      );
    });

  const top = (sheet: Locator) =>
    sheet.evaluate((node) => Math.round(node.getBoundingClientRect().top));

  const state = async (page: Page) =>
    (await page.locator("#state").textContent()) ?? "";

  /** Rests before the release, so it is no flick. */
  const drag = async (page: Page, sheet: Locator, dy: number) => {
    const y = (await top(sheet)) + 12;
    await page.mouse.move(200, y);
    await page.mouse.down();
    for (let step = 1; step <= 10; step += 1) {
      await page.mouse.move(200, y + (dy * step) / 10);
      await page.waitForTimeout(30);
    }
    await page.waitForTimeout(150);
    await page.mouse.up();
  };

  it("rests at the bottom edge, closes on Escape and gives focus back", async () => {
    const { page, sheet } = await open("Info");
    const box = await sheet.boundingBox();
    assert.strictEqual(Math.round(box?.height ?? 0), HEIGHT * 0.62);
    assert.strictEqual(Math.round((box?.y ?? 0) + (box?.height ?? 0)), HEIGHT);
    await page.keyboard.press("Escape");
    await sheet.waitFor({ state: "detached" });
    assert.isTrue(
      await page
        .getByRole("button", { name: "Open Info" })
        .evaluate((node) => node === document.activeElement),
    );
  }, 60_000);

  it("closes on a press on the scrim", async () => {
    const { page, sheet } = await open("Info");
    await page.mouse.click(200, 40);
    await sheet.waitFor({ state: "detached" });
    assert.include(await state(page), "outside-press");
  }, 60_000);

  it("follows the grab bar, settles back from a short drag and closes past half", async () => {
    const { page, sheet } = await open("Info");
    const rest = await top(sheet);
    await drag(page, sheet, 80);
    await settled(sheet);
    assert.strictEqual(await top(sheet), rest);
    await drag(page, sheet, 300);
    await sheet.waitFor({ state: "detached" });
    assert.include(await state(page), "swipe");
  }, 60_000);

  it("leaves a mouse drag on the content to the text", async () => {
    const { page, sheet } = await open("Info");
    const box = await sheet.getByText("Row 3", { exact: true }).boundingBox();
    const y = (box?.y ?? 0) + 5;
    await page.mouse.move(20, y);
    await page.mouse.down();
    await page.mouse.move(60, y + 300, { steps: 10 });
    await page.mouse.up();
    await settled(sheet);
    assert.isTrue(await sheet.isVisible());
    assert.notInclude(await state(page), "swipe");
  }, 60_000);

  it("closes by a finger on content scrolled to its top, and scrolls it otherwise", async () => {
    const { page, sheet } = await open("Info", { hasTouch: true });
    const cdp = await page.context().newCDPSession(page);
    const swipe = async (from: number, to: number) => {
      const send = (
        type: "touchStart" | "touchMove" | "touchEnd",
        y?: number,
      ) =>
        cdp.send("Input.dispatchTouchEvent", {
          type,
          touchPoints: y === undefined ? [] : [{ x: 200, y }],
        });
      await send("touchStart", from);
      for (let step = 1; step <= 10; step += 1) {
        await send("touchMove", from + ((to - from) * step) / 10);
        await page.waitForTimeout(20);
      }
      await send("touchEnd");
    };
    const scrolled = () =>
      sheet.evaluate((node) =>
        Math.max(
          ...[...node.querySelectorAll("div")].map((div) => div.scrollTop),
        ),
      );
    await swipe(700, 400);
    // A fling runs on after the finger lifts.
    await page.waitForTimeout(1500);
    assert.isAbove(await scrolled(), 0, "the content didn't scroll");
    await swipe(400, 500);
    await page.waitForTimeout(1500);
    assert.isTrue(await sheet.isVisible());
    await sheet.evaluate((node) => {
      for (const div of node.querySelectorAll("div")) div.scrollTop = 0;
    });
    await page.waitForTimeout(100);
    await swipe(400, 750);
    await sheet.waitFor({ state: "detached" });
  }, 60_000);

  it("slides back when the caller refuses a swipe, and ignores the scrim", async () => {
    const { page, sheet } = await open("Form");
    const rest = await top(sheet);
    await page.mouse.click(200, 40);
    await drag(page, sheet, HEIGHT - rest - 20);
    await page.waitForFunction(() =>
      document.querySelector("#state")?.textContent.includes("swipe"),
    );
    await page.waitForTimeout(100);
    await settled(sheet);
    assert.strictEqual(await top(sheet), rest);
    assert.notInclude(await state(page), "outside-press");
    await page.keyboard.press("Escape");
    await sheet.waitFor({ state: "detached" });
  }, 60_000);

  it("rests at a snap point, under a full scrim, with its last row in reach", async () => {
    const { page, sheet } = await open("Snaps");
    assert.strictEqual(await top(sheet), HEIGHT * 0.08);
    await drag(page, sheet, 300);
    await page.waitForFunction(() =>
      document.querySelector("#state")?.textContent.includes("snap=0.5"),
    );
    await settled(sheet);
    assert.strictEqual(await top(sheet), HEIGHT / 2);
    assert.strictEqual(
      await page
        .locator("[data-drawer-backdrop][data-open]")
        .evaluate((node) => getComputedStyle(node).opacity),
      "1",
    );
    await sheet.evaluate((node) => {
      for (const div of node.querySelectorAll("div")) div.scrollTop = 1e6;
    });
    const last = await sheet.getByText("Row 60", { exact: true }).boundingBox();
    assert.isAtMost((last?.y ?? 0) + (last?.height ?? 0), HEIGHT);

    await sheet.getByRole("button", { name: "Resize" }).press("Enter");
    await page.waitForFunction(() =>
      document.querySelector("#state")?.textContent.includes("snap=1"),
    );
    await settled(sheet);
    assert.strictEqual(await top(sheet), HEIGHT * 0.08);
  }, 60_000);

  it("scrolls its last row into view at a snap point in Firefox", async () => {
    const { sheet } = await open("Snaps", {}, newFirefoxPage);
    await sheet.getByRole("button", { name: "Resize" }).press("Enter");
    await settled(sheet);
    assert.strictEqual(await top(sheet), HEIGHT / 2);
    await sheet.evaluate((node) => {
      for (const div of node.querySelectorAll("div")) div.scrollTop = 1e6;
    });
    const last = await sheet.getByText("Row 60", { exact: true }).boundingBox();
    assert.isNotNull(last);
    assert.isAtMost(last.y + last.height, HEIGHT);
  }, 60_000);

  it("scrolls by the keys with nothing else to focus, and names what scrolls", async () => {
    const { page, sheet } = await open("Info");
    const body = sheet.getByRole("group", { name: "Info", exact: true });
    await body.waitFor();
    await page.keyboard.press("Tab");
    assert.isTrue(
      await body.evaluate((node) => node === document.activeElement),
    );
    await page.keyboard.press("End");
    await page.waitForFunction(
      () => (document.activeElement?.scrollTop ?? 0) > 0,
    );
  }, 60_000);

  it("adds no tab stop to content that fits, until a snap point cuts it", async () => {
    const { sheet } = await open("Cut");
    const group = sheet.getByRole("group", { name: "Cut" });
    await sheet.page().waitForTimeout(200);
    assert.strictEqual(await group.count(), 0);
    await sheet.getByRole("button", { name: "Resize" }).press("Enter");
    await group.waitFor();
    await sheet.getByRole("button", { name: "Resize" }).press("Enter");
    await group.waitFor({ state: "detached" });
  }, 60_000);

  it("focuses the first field of an overflowing sheet, not its body", async () => {
    const { page, sheet } = await open("Fields");
    const isFocused = async () => {
      await sheet.getByRole("group", { name: "Fields" }).waitFor();
      return sheet
        .getByRole("textbox", { name: "Name" })
        .evaluate((node) => node === document.activeElement);
    };
    assert.isTrue(await isFocused());
    await page.keyboard.press("Escape");
    await sheet.waitFor({ state: "hidden" });
    await page.getByRole("button", { name: "Open Fields" }).click();
    assert.isTrue(await isFocused(), "on a second open, kept mounted");
  }, 60_000);

  it("is an alert dialog, named by its title, with role: alertdialog", async () => {
    const page = await newPage({ viewport: { width: 400, height: HEIGHT } });
    page.setDefaultTimeout(10_000);
    await page.goto("/");
    await page.getByRole("button", { name: "Open Required" }).click();
    await page
      .getByRole("alertdialog", { name: "Terms changed", exact: true })
      .waitFor();
  }, 60_000);

  it("draws no content before it opens", async () => {
    const page = await newPage();
    await page.goto("/");
    await page.getByRole("button", { name: "Open Info" }).waitFor();
    assert.strictEqual(await page.evaluate("drawnClosed()"), 0);
  }, 60_000);

  it("leaves the page usable with modal: false", async () => {
    const { page, sheet } = await open("Plain");
    await page.getByRole("button", { name: "Count" }).click();
    await page.getByText("count=1").waitFor();
    assert.isTrue(await sheet.isVisible());
    assert.strictEqual(
      await page.locator("[data-drawer-backdrop][data-open]").count(),
      0,
    );
  }, 60_000);

  it("shrinks and lifts under a sheet opened from its content, with one scrim", async () => {
    const { page, sheet } = await open("Outer");
    const before = await sheet.boundingBox();
    await sheet.getByRole("button", { name: "Open Inner" }).click();
    const inner = page.getByRole("dialog", { name: "Inner", exact: true });
    await inner.waitFor();
    // A modal hides the page behind it from roles.
    const covered = page.locator('[aria-label="Outer"]');
    await settled(covered);
    const after = await covered.boundingBox();
    assert.closeTo(after?.width ?? 0, (before?.width ?? 0) * 0.96, 0.5);
    assert.closeTo(after?.y ?? 0, (before?.y ?? 0) - 8, 0.5);
    assert.strictEqual(
      await page.locator("[data-drawer-backdrop][data-open]").count(),
      1,
    );
    await settled(inner);
    await page.keyboard.press("Escape");
    await inner.waitFor({ state: "detached" });
    await settled(sheet);
    assert.strictEqual((await sheet.boundingBox())?.width, before?.width);
  }, 60_000);

  it("fades in place under reduced motion", async () => {
    const { page, sheet } = await open("Info", { reducedMotion: "reduce" });
    const rest = await top(sheet);
    await page.keyboard.press("Escape");
    const during = await page
      .waitForFunction(() => {
        const node = document.querySelector(
          '[aria-label="Info"][data-ending-style]',
        );
        const opacity = Number(node && getComputedStyle(node).opacity);
        return opacity > 0 && opacity < 1
          ? Math.round(node?.getBoundingClientRect().top ?? 0)
          : false;
      })
      .then((handle) => handle.jsonValue());
    assert.strictEqual(during, rest);
    await sheet.waitFor({ state: "detached" });
  }, 60_000);
});
