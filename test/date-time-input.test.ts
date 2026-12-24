import path from "node:path";

import { assert, describe, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import { chromium } from "playwright";
import { createServer } from "vite";

describe("DateTimeInput", () => {
  it("joins a picked day and a typed time, keeps both inside min and max, and its closed popover takes no clicks", async () => {
    const server = await createServer({
      configFile: false,
      root: path.join(import.meta.dirname, "date-time-input-client"),
      cacheDir: path.join(
        import.meta.dirname,
        "../node_modules/.vite/date-time-input",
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
      const output = page.locator("output");
      await output.waitFor();
      const date = page.getByRole("textbox", { name: "Starts", exact: true });
      const time = page.getByRole("textbox", { name: "Starts time" });
      const toggle = page.getByRole("button", { name: "Open calendar" });
      const dialog = page.getByRole("dialog", { name: "Choose date" });
      const below = page.getByRole("button", { name: "Below" });
      // Waits for focus to reach the control the label names.
      const focusOn = (label: string) =>
        page.waitForFunction(
          (name) => document.activeElement?.getAttribute("aria-label") === name,
          label,
          { timeout: 2000 },
        );

      // The closed popover takes no clicks: the button under it gets them.
      await below.click({ timeout: 2000 });
      assert.strictEqual(await output.textContent(), "value=none below=1");

      // A time typed before a day waits for one; a day picked in the
      // calendar takes it.
      await time.fill("2:30 pm");
      await time.press("Enter");
      assert.strictEqual(await output.textContent(), "value=none below=1");
      assert.strictEqual(await time.inputValue(), "2:30 PM");
      await toggle.click();
      await dialog.waitFor();
      await dialog
        .getByRole("button", { name: "Monday, June 23, 2025", exact: true })
        .click();
      assert.strictEqual(
        await output.textContent(),
        "value=2025-06-23T14:30 below=1",
      );
      await dialog.waitFor({ state: "hidden" });
      await below.click({ timeout: 2000 });
      assert.strictEqual(
        await output.textContent(),
        "value=2025-06-23T14:30 below=2",
      );

      // The arrows step the time by 15 minutes.
      await time.focus();
      await time.press("ArrowUp");
      assert.strictEqual(
        await output.textContent(),
        "value=2025-06-23T14:45 below=2",
      );

      // From the keyboard: Enter opens the calendar on the day, the arrows
      // move, Enter picks, the time stays, and focus comes back.
      await toggle.focus();
      await page.keyboard.press("Enter");
      await dialog.waitFor();
      await focusOn("Monday, June 23, 2025, selected");
      await page.keyboard.press("ArrowRight");
      await page.keyboard.press("Enter");
      assert.strictEqual(
        await output.textContent(),
        "value=2025-06-24T14:45 below=2",
      );
      await dialog.waitFor({ state: "hidden" });
      await focusOn("Open calendar");

      // On max's day, a typed time past max's stays, as invalid, and a step past
      // it is refused.
      await date.fill("6/30/2025");
      await date.press("Enter");
      assert.strictEqual(
        await output.textContent(),
        "value=2025-06-30T14:45 below=2",
      );
      await time.fill("6:00 pm");
      await time.press("Tab");
      assert.strictEqual(
        await output.textContent(),
        "value=2025-06-30T14:45 below=2",
      );
      assert.strictEqual(await time.inputValue(), "6:00 pm");
      assert.strictEqual(await time.getAttribute("aria-invalid"), "true");
      await time.fill("4:50 pm");
      await time.press("Enter");
      await time.press("ArrowUp");
      assert.strictEqual(
        await output.textContent(),
        "value=2025-06-30T16:50 below=2",
      );

      const clear = page.getByRole("button", { name: "Clear Starts" });
      const hasFocus = () =>
        date.evaluate((element) => element === document.activeElement);
      await clear.press("Enter");
      assert.strictEqual(await output.textContent(), "value=none below=2");
      assert.strictEqual(await date.inputValue(), "");
      assert.strictEqual(await time.inputValue(), "");
      assert.isTrue(await hasFocus());
      await date.fill("6/20/2025");
      await date.press("Enter");
      await clear.click();
      assert.strictEqual(await output.textContent(), "value=none below=2");
      assert.isTrue(await hasFocus());
    } finally {
      await browser.close();
      await server.close();
    }
  }, 60_000);

  it("drops a typed time on an arrow step, with a day and before one", async () => {
    const server = await createServer({
      configFile: false,
      root: path.join(import.meta.dirname, "date-time-input-client"),
      cacheDir: path.join(
        import.meta.dirname,
        "../node_modules/.vite/date-time-input",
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
      const output = page.locator("output");
      await output.waitFor();
      const date = page.getByRole("textbox", { name: "Starts", exact: true });
      const time = page.getByRole("textbox", { name: "Starts time" });

      await time.fill("2:00 pm");
      await time.press("ArrowUp");
      assert.strictEqual(await time.inputValue(), "12:15 PM");
      await time.press("Tab");
      assert.strictEqual(await time.inputValue(), "12:15 PM");
      await date.fill("6/20/2025");
      await date.press("Enter");
      assert.strictEqual(
        await output.textContent(),
        "value=2025-06-20T12:15 below=0",
      );

      await time.fill("2:00 pm");
      await time.press("ArrowDown");
      assert.strictEqual(await time.inputValue(), "12:00 PM");
      await time.press("Tab");
      assert.strictEqual(
        await output.textContent(),
        "value=2025-06-20T12:00 below=0",
      );
      await time.press("ArrowUp");
      await time.fill("3:00 pm");
      await time.press("Tab");
      assert.strictEqual(
        await output.textContent(),
        "value=2025-06-20T15:00 below=0",
      );

      await time.press("ArrowUp");
      await time.press("ControlOrMeta+a");
      await page.keyboard.type("4:00 pm");
      assert.strictEqual(await time.inputValue(), "4:00 pm");
      await time.press("Enter");
      assert.strictEqual(
        await output.textContent(),
        "value=2025-06-20T16:00 below=0",
      );
      await time.fill("5");
      await time.press("ArrowUp");
      await time.press("ControlOrMeta+a");
      await page.keyboard.type("5:00 pm");
      assert.strictEqual(await time.inputValue(), "5:00 pm");

      await time.fill("9:00");
      await time.press("Enter");
      await time.fill("9:15 AM");
      await time.press("ArrowUp");
      await time.press("ControlOrMeta+a");
      await page.keyboard.type("9:15");
      await time.press("Enter");
      assert.strictEqual(
        await output.textContent(),
        "value=2025-06-20T09:15 below=0",
      );
      assert.strictEqual(await time.inputValue(), "9:15 AM");
    } finally {
      await browser.close();
      await server.close();
    }
  }, 60_000);

  it("opens on the first day `dateConstraints` allows, and picks no day it refuses", async () => {
    const server = await createServer({
      configFile: false,
      root: path.join(import.meta.dirname, "date-time-input-client"),
      cacheDir: path.join(
        import.meta.dirname,
        "../node_modules/.vite/date-time-input",
      ),
      server: { port: 0, host: "127.0.0.1" },
      logLevel: "silent",
      plugins: [stylex.vite({ dev: true, classNamePrefix: "app" })],
    });
    const browser = await chromium.launch();
    try {
      await server.listen();
      const page = await browser.newPage();
      await page.goto(`${server.resolvedUrls?.local[0] ?? ""}?weekdays`);
      const output = page.locator("output");
      await output.waitFor();
      const dialog = page.getByRole("dialog");
      const focusOn = (label: string) =>
        page.waitForFunction(
          (name) => document.activeElement?.getAttribute("aria-label") === name,
          label,
          { timeout: 2000 },
        );

      await page.getByRole("button", { name: "Open calendar" }).focus();
      await page.keyboard.press("Enter");
      await dialog.waitFor();
      await focusOn("Monday, June 2, 2025");

      await page.keyboard.press("ArrowLeft");
      await focusOn("Sunday, June 1, 2025");
      assert.strictEqual(
        await dialog
          .getByRole("button", { name: "Sunday, June 1, 2025", exact: true })
          .getAttribute("aria-disabled"),
        "true",
      );
      await page.keyboard.press("Enter");
      assert.strictEqual(await output.textContent(), "value=none below=0");
      assert.isTrue(await dialog.isVisible());

      await dialog
        .getByRole("button", { name: "Saturday, June 7, 2025", exact: true })
        .click({ force: true });
      assert.strictEqual(await output.textContent(), "value=none below=0");
      await dialog
        .getByRole("button", { name: "Monday, June 9, 2025", exact: true })
        .click();
      assert.strictEqual(
        await output.textContent(),
        "value=2025-06-09T12:00 below=0",
      );
    } finally {
      await browser.close();
      await server.close();
    }
  }, 60_000);

  it("keeps a typed date `dateConstraints` or `min` refuses, and shows it as invalid", async () => {
    const server = await createServer({
      configFile: false,
      root: path.join(import.meta.dirname, "date-time-input-client"),
      cacheDir: path.join(
        import.meta.dirname,
        "../node_modules/.vite/date-time-input",
      ),
      server: { port: 0, host: "127.0.0.1" },
      logLevel: "silent",
      plugins: [stylex.vite({ dev: true, classNamePrefix: "app" })],
    });
    const browser = await chromium.launch();
    try {
      await server.listen();
      const page = await browser.newPage();
      await page.goto(`${server.resolvedUrls?.local[0] ?? ""}?weekdays`);
      const output = page.locator("output");
      await output.waitFor();
      const input = page.getByRole("textbox", { name: "Starts", exact: true });
      const alert = page.getByRole("alert");
      const seen = async () => ({
        output: await output.textContent(),
        text: await input.inputValue(),
        ariaInvalid: await input.getAttribute("aria-invalid"),
        alerts: await alert.allTextContents(),
      });

      await input.fill("6/7/2025");
      await input.press("Enter");
      const saturday = {
        output: "value=none below=0",
        text: "6/7/2025",
        ariaInvalid: "true",
        alerts: ["Enter an available date"],
      };
      assert.deepStrictEqual(await seen(), saturday);
      await input.press("Tab");
      assert.deepStrictEqual(await seen(), saturday);

      await input.press("ControlOrMeta+a");
      await page.keyboard.type("6/9/2025");
      assert.deepStrictEqual(await seen(), {
        output: "value=none below=0",
        text: "6/9/2025",
        ariaInvalid: null,
        alerts: [],
      });
      await input.press("Enter");
      assert.deepStrictEqual(await seen(), {
        output: "value=2025-06-09T12:00 below=0",
        text: "06/09/2025",
        ariaInvalid: null,
        alerts: [],
      });

      await input.fill("5/30/2025");
      await input.press("Tab");
      assert.deepStrictEqual(await seen(), {
        output: "value=2025-06-09T12:00 below=0",
        text: "5/30/2025",
        ariaInvalid: "true",
        alerts: ["Enter a date from 06/01/2025 to 06/30/2025"],
      });

      await page.getByRole("button", { name: "Open calendar" }).click();
      await page
        .getByRole("button", { name: "Monday, June 9, 2025, selected" })
        .click();
      assert.deepStrictEqual(await seen(), {
        output: "value=2025-06-09T12:00 below=0",
        text: "06/09/2025",
        ariaInvalid: null,
        alerts: [],
      });

      await input.fill("6/8/2025");
      await input.press("Enter");
      await input.fill("");
      await input.press("Enter");
      assert.deepStrictEqual(await seen(), {
        output: "value=none below=0",
        text: "",
        ariaInvalid: null,
        alerts: [],
      });
    } finally {
      await browser.close();
      await server.close();
    }
  }, 60_000);

  it("reopens its calendar on the value", async () => {
    const server = await createServer({
      configFile: false,
      root: path.join(import.meta.dirname, "date-time-input-client"),
      cacheDir: path.join(
        import.meta.dirname,
        "../node_modules/.vite/date-time-input",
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
      const output = page.locator("output");
      await output.waitFor();
      const input = page.getByRole("textbox", { name: "Starts", exact: true });
      const toggle = page.getByRole("button", { name: "Open calendar" });
      const dialog = page.getByRole("dialog", { name: "Choose date" });
      const waitForFocusedDay = async () => {
        await page.waitForFunction(
          () => document.activeElement?.closest("[role=grid]") !== null,
          undefined,
          { timeout: 2000 },
        );
        return page.evaluate(() =>
          document.activeElement?.getAttribute("aria-label"),
        );
      };

      await input.fill("6/18/2025");
      await input.press("Enter");
      await toggle.click();
      assert.strictEqual(
        await waitForFocusedDay(),
        "Wednesday, June 18, 2025, selected",
      );
      await page.keyboard.press("ArrowRight");
      assert.strictEqual(await waitForFocusedDay(), "Thursday, June 19, 2025");
      await page.keyboard.press("Escape");
      await dialog.waitFor({ state: "hidden" });
      await input.fill("6/25/2025");
      await input.press("Enter");
      assert.strictEqual(
        await output.textContent(),
        "value=2025-06-25T12:00 below=0",
      );

      await toggle.click();
      assert.strictEqual(
        await waitForFocusedDay(),
        "Wednesday, June 25, 2025, selected",
      );
      await page.keyboard.press("ArrowRight");
      await page.keyboard.press("Escape");
      await dialog.waitFor({ state: "hidden" });
      assert.isTrue(
        await toggle.evaluate((element) => element === document.activeElement),
      );
      await page.keyboard.press("Enter");
      assert.strictEqual(
        await waitForFocusedDay(),
        "Wednesday, June 25, 2025, selected",
      );
    } finally {
      await browser.close();
      await server.close();
    }
  }, 60_000);

  it("reopens on the value after its calendar showed another month", async () => {
    const server = await createServer({
      configFile: false,
      root: path.join(import.meta.dirname, "date-time-input-client"),
      cacheDir: path.join(
        import.meta.dirname,
        "../node_modules/.vite/date-time-input",
      ),
      server: { port: 0, host: "127.0.0.1" },
      logLevel: "silent",
      plugins: [stylex.vite({ dev: true, classNamePrefix: "app" })],
    });
    const browser = await chromium.launch();
    try {
      await server.listen();
      const page = await browser.newPage();
      await page.goto(`${server.resolvedUrls?.local[0] ?? ""}?unbounded`);
      await page.locator("output").waitFor();
      const input = page.getByRole("textbox", { name: "Starts", exact: true });
      const toggle = page.getByRole("button", { name: "Open calendar" });
      const dialog = page.getByRole("dialog", { name: "Choose date" });
      const nextMonth = dialog.getByRole("button", { name: "Next month" });
      const july = dialog.getByRole("grid", { name: "July 2025" });
      const settledFocus = async () => {
        await dialog.waitFor();
        await page.waitForTimeout(200);
        return page.evaluate(
          () =>
            document.activeElement?.getAttribute("aria-label") ??
            document.activeElement?.tagName,
        );
      };
      const pageByKey = () => page.keyboard.press("PageDown");
      const pageByButton = () => nextMonth.click();
      const escape = () => page.keyboard.press("Escape");
      const pressOutside = () => page.mouse.click(700, 500);

      await input.fill("6/18/2025");
      await input.press("Enter");

      for (const [showNextMonth, dismiss] of [
        [pageByKey, escape],
        [pageByButton, escape],
        [pageByKey, pressOutside],
        [pageByButton, pressOutside],
      ] as const) {
        await toggle.click();
        assert.strictEqual(
          await settledFocus(),
          "Wednesday, June 18, 2025, selected",
        );
        await showNextMonth();
        await july.waitFor();
        await dismiss();
        await dialog.waitFor({ state: "hidden" });

        await toggle.click();
        assert.strictEqual(
          await settledFocus(),
          "Wednesday, June 18, 2025, selected",
        );
        await page.keyboard.press("ArrowRight");
        assert.strictEqual(await settledFocus(), "Thursday, June 19, 2025");
        await page.keyboard.press("Escape");
        await dialog.waitFor({ state: "hidden" });
      }

      await toggle.click();
      await pageByButton();
      await july
        .getByRole("button", { name: "Wednesday, July 9, 2025", exact: true })
        .click();
      await dialog.waitFor({ state: "hidden" });
      await toggle.click();
      assert.strictEqual(
        await settledFocus(),
        "Wednesday, July 9, 2025, selected",
      );
      await page.keyboard.press("Escape");

      await page.getByRole("button", { name: "Clear Starts" }).click();
      await toggle.click();
      assert.strictEqual(await settledFocus(), "Friday, June 20, 2025");
      await pageByKey();
      await july.waitFor();
      await page.keyboard.press("Escape");
      await dialog.waitFor({ state: "hidden" });
      await toggle.click();
      assert.strictEqual(await settledFocus(), "Friday, June 20, 2025");
    } finally {
      await browser.close();
      await server.close();
    }
  }, 60_000);
});
