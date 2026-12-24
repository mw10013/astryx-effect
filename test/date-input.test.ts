import path from "node:path";

import { afterAll, assert, beforeAll, describe, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import * as DateTime from "effect/DateTime";
import { type Browser, chromium } from "playwright";
import { createServer, type ViteDevServer } from "vite";

import { monthOf } from "#astryx-effect/DateInput.ts";

describe("DateInput", () => {
  let server: ViteDevServer;
  let browser: Browser;

  beforeAll(async () => {
    server = await createServer({
      configFile: false,
      root: path.join(import.meta.dirname, "date-input-client"),
      cacheDir: path.join(
        import.meta.dirname,
        "../node_modules/.vite/date-input",
      ),
      server: { port: 0, host: "127.0.0.1" },
      logLevel: "silent",
      plugins: [stylex.vite({ dev: true, classNamePrefix: "app" })],
    });
    await server.listen();
    browser = await chromium.launch();
  }, 60_000);

  afterAll(async () => {
    await browser.close();
    await server.close();
  });

  const open = async (query = "") => {
    const page = await browser.newPage();
    await page.goto(`${server.resolvedUrls?.local[0] ?? ""}${query}`);
    const output = page.locator("output");
    await output.waitFor();
    const dialog = page.getByRole("dialog", { name: "Choose date" });
    return {
      page,
      output,
      dialog,
      input: page.getByLabel("Start date", { exact: true }),
      toggle: page.getByRole("button", { name: "Open calendar" }),
      clear: page.getByRole("button", { name: "Clear Start date" }),
      day: (name: string) => dialog.getByRole("button", { name, exact: true }),
      focusOn: (label: string) =>
        page.waitForFunction(
          (name) => document.activeElement?.getAttribute("aria-label") === name,
          label,
          { timeout: 2000 },
        ),
    };
  };

  it("takes a typed date, one picked from the calendar, and clears", async () => {
    const { page, output, dialog, input, toggle, clear, day } = await open();
    await page.getByText("Start date", { exact: true }).click();
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.type("6/20/2025");
    await page.keyboard.press("Enter");
    assert.strictEqual(await output.textContent(), "date=2025-06-20");

    await toggle.click();
    await day("Monday, June 23, 2025").click();
    await dialog.waitFor({ state: "hidden" });
    assert.strictEqual(await output.textContent(), "date=2025-06-23");
    assert.strictEqual(await input.inputValue(), "06/23/2025");

    await clear.click();
    assert.strictEqual(await output.textContent(), "date=none");
    assert.strictEqual(await input.inputValue(), "");
    assert.strictEqual(await clear.count(), 0);
  }, 60_000);

  it("clears text still being typed, and puts focus in the field", async () => {
    const { page, output, input, clear } = await open();
    await input.fill("8/5/2025");
    await clear.click();
    await page.waitForFunction(
      () => document.activeElement?.tagName === "INPUT",
      undefined,
      { timeout: 2000 },
    );
    await page.keyboard.press("Tab");
    assert.strictEqual(await output.textContent(), "date=none");
    assert.strictEqual(await input.inputValue(), "");
  }, 60_000);

  it("draws a status field's focus ring for its input, not for its buttons", async () => {
    const { page, input, toggle, clear } = await open("?warning");
    // The page loads no theme, which gives the ring its color.
    await page.addStyleTag({
      content: ":root { --color-accent-muted: rgb(0, 0, 255); }",
    });
    const box = page.locator(".astryx-date-input");
    const shadow = () =>
      box.evaluate((element) => {
        for (const animation of element.getAnimations()) animation.finish();
        return getComputedStyle(element).boxShadow;
      });
    await input.focus();
    assert.include(await shadow(), "inset");
    await clear.focus();
    assert.strictEqual(await shadow(), "none");
    await toggle.focus();
    assert.strictEqual(await shadow(), "none");
  }, 60_000);

  it("is touched when focus leaves the field, not when it moves into the calendar", async () => {
    const { page, input, toggle, focusOn } = await open();
    const touched = page.locator("input[data-touched]");
    await input.focus();
    await toggle.click();
    await focusOn("Wednesday, June 18, 2025");
    await page.keyboard.press("Escape");
    await focusOn("Open calendar");
    assert.strictEqual(await touched.count(), 0);
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Shift+Tab");
    await touched.waitFor({ timeout: 2000 });
  }, 60_000);

  it("opens with focus on a day after Clear changes the month, and closes on Escape", async () => {
    const { page, dialog, input, toggle, clear, focusOn } = await open();
    await input.fill("8/5/2025");
    await input.press("Enter");
    await clear.click();
    await toggle.click();
    await focusOn("Friday, June 20, 2025");
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden", timeout: 2000 });
  }, 60_000);

  it("opens on a month with a day in range, and picks no day `dateConstraints` refuses", async () => {
    const { page, output, toggle, day, focusOn } = await open("?weekdays");
    await toggle.click();
    await focusOn("Monday, June 2, 2025");
    await page.keyboard.press("ArrowLeft");
    await focusOn("Sunday, June 1, 2025");
    await page.keyboard.press("Enter");
    await day("Saturday, June 7, 2025").click({ force: true });
    assert.strictEqual(await output.textContent(), "date=none");
    await day("Friday, June 6, 2025").click();
    assert.strictEqual(await output.textContent(), "date=2025-06-06");
  }, 60_000);

  it("draws no clear button while read-only", async () => {
    const { input, clear } = await open("?readonly");
    assert.strictEqual(await input.inputValue(), "06/18/2025");
    assert.strictEqual(await clear.count(), 0);
  }, 60_000);

  it("opens on the month of a zoned value's own day", () => {
    const value = DateTime.makeZonedUnsafe("2025-07-01T02:00:00Z", {
      timeZone: "America/New_York",
    });
    assert.strictEqual(
      DateTime.formatIsoDateUtc(monthOf({ value, today: value })),
      "2025-06-01",
    );
  });
});
