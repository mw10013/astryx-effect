import path from "node:path";

import { assert, describe, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import { chromium } from "playwright";
import { createServer } from "vite";

describe("DateInput", () => {
  it("takes a typed date, picks one from its popover, and its closed popover takes no clicks", async () => {
    const server = await createServer({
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
    const browser = await chromium.launch();
    try {
      await server.listen();
      const page = await browser.newPage();
      await page.goto(server.resolvedUrls?.local[0] ?? "");
      const output = page.locator("output");
      await output.waitFor();
      const input = page.getByRole("textbox", { name: "Start date" });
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
      assert.strictEqual(await output.textContent(), "date=2025-06-18 below=1");

      // A typed date commits on Enter.
      await input.fill("6/20/2025");
      await input.press("Enter");
      assert.strictEqual(await output.textContent(), "date=2025-06-20 below=1");

      // The button opens the calendar on the value's month; a click on a day
      // picks it and closes the popover.
      await toggle.click();
      await dialog.waitFor();
      await dialog
        .getByRole("button", { name: "Monday, June 23, 2025", exact: true })
        .click();
      assert.strictEqual(await output.textContent(), "date=2025-06-23 below=1");
      await dialog.waitFor({ state: "hidden" });
      await below.click({ timeout: 2000 });
      assert.strictEqual(await output.textContent(), "date=2025-06-23 below=2");

      // From the keyboard: Enter opens it on the picked day, the arrows
      // move, Enter picks, and focus comes back to the button.
      await toggle.focus();
      await page.keyboard.press("Enter");
      await dialog.waitFor();
      const selected = dialog.getByRole("button", {
        name: "Monday, June 23, 2025, selected",
      });
      assert.isTrue(
        await selected.evaluate(
          (element) => element === document.activeElement,
        ),
      );
      await page.keyboard.press("ArrowRight");
      await page.keyboard.press("ArrowDown");
      await focusOn("Tuesday, July 1, 2025");
      await page.keyboard.press("Enter");
      assert.strictEqual(await output.textContent(), "date=2025-07-01 below=2");
      await dialog.waitFor({ state: "hidden" });
      await focusOn("Open calendar");

      // Escape closes it without picking.
      await page.keyboard.press("Enter");
      await dialog.waitFor();
      await page.keyboard.press("Escape");
      await dialog.waitFor({ state: "hidden" });
      assert.strictEqual(await output.textContent(), "date=2025-07-01 below=2");

      const clear = page.getByRole("button", { name: "Clear Start date" });
      const hasFocus = () =>
        input.evaluate((element) => element === document.activeElement);
      await clear.press("Enter");
      assert.strictEqual(await output.textContent(), "date=none below=2");
      assert.strictEqual(await input.inputValue(), "");
      assert.isTrue(await hasFocus());
      await input.fill("6/20/2025");
      await input.press("Enter");
      await clear.click();
      assert.strictEqual(await output.textContent(), "date=none below=2");
      assert.isTrue(await hasFocus());
    } finally {
      await browser.close();
      await server.close();
    }
  }, 60_000);

  it("opens on the first day `dateConstraints` allows, and picks no day it refuses", async () => {
    const server = await createServer({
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
      assert.strictEqual(await output.textContent(), "date=none below=0");
      assert.isTrue(await dialog.isVisible());

      await page.keyboard.press("PageDown");
      await focusOn("Tuesday, July 1, 2025");
      const saturday = dialog.getByRole("button", {
        name: "Saturday, July 5, 2025",
        exact: true,
      });
      assert.strictEqual(await saturday.getAttribute("aria-disabled"), "true");
      await saturday.click({ force: true });
      assert.strictEqual(await output.textContent(), "date=none below=0");
      await dialog
        .getByRole("button", { name: "Monday, July 7, 2025", exact: true })
        .click();
      assert.strictEqual(await output.textContent(), "date=2025-07-07 below=0");
    } finally {
      await browser.close();
      await server.close();
    }
  }, 60_000);

  it("keeps a typed date `dateConstraints` or `min` refuses, and shows it as invalid", async () => {
    const server = await createServer({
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
    const browser = await chromium.launch();
    try {
      await server.listen();
      const page = await browser.newPage();
      await page.goto(`${server.resolvedUrls?.local[0] ?? ""}?weekdays`);
      const output = page.locator("output");
      await output.waitFor();
      const input = page.getByRole("textbox", {
        name: "Start date",
        exact: true,
      });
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
        output: "date=none below=0",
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
        output: "date=none below=0",
        text: "6/9/2025",
        ariaInvalid: null,
        alerts: [],
      });
      await input.press("Enter");
      assert.deepStrictEqual(await seen(), {
        output: "date=2025-06-09 below=0",
        text: "06/09/2025",
        ariaInvalid: null,
        alerts: [],
      });

      await input.fill("5/30/2025");
      await input.press("Tab");
      assert.deepStrictEqual(await seen(), {
        output: "date=2025-06-09 below=0",
        text: "5/30/2025",
        ariaInvalid: "true",
        alerts: ["Enter a date on or after 06/01/2025"],
      });

      await page.getByRole("button", { name: "Open calendar" }).click();
      await page
        .getByRole("button", { name: "Monday, June 9, 2025, selected" })
        .click();
      assert.deepStrictEqual(await seen(), {
        output: "date=2025-06-09 below=0",
        text: "06/09/2025",
        ariaInvalid: null,
        alerts: [],
      });

      await input.fill("6/8/2025");
      await input.press("Enter");
      await input.fill("");
      await input.press("Enter");
      assert.deepStrictEqual(await seen(), {
        output: "date=none below=0",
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
      root: path.join(import.meta.dirname, "date-input-client"),
      cacheDir: path.join(
        import.meta.dirname,
        "../node_modules/.vite/date-input",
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
      const input = page.getByRole("textbox", {
        name: "Start date",
        exact: true,
      });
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
      assert.strictEqual(await output.textContent(), "date=2025-06-25 below=0");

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

      await page.keyboard.press("ArrowRight");
      await page.keyboard.press("Escape");
      await page.getByRole("button", { name: "Clear Start date" }).click();
      await toggle.click();
      assert.strictEqual(await waitForFocusedDay(), "Friday, June 20, 2025");
    } finally {
      await browser.close();
      await server.close();
    }
  }, 60_000);

  it("announces a refused date in an `InputGroup`", async () => {
    const server = await createServer({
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
    const browser = await chromium.launch();
    try {
      await server.listen();
      const page = await browser.newPage();
      await page.goto(`${server.resolvedUrls?.local[0] ?? ""}?weekdays&group`);
      const output = page.locator("output");
      await output.waitFor();
      const input = page.getByRole("textbox", { name: "Trip Start date" });

      await input.fill("6/7/2025");
      await input.press("Enter");
      assert.strictEqual(await output.textContent(), "date=none below=0");
      assert.strictEqual(await input.inputValue(), "6/7/2025");
      assert.strictEqual(await input.getAttribute("aria-invalid"), "true");
      assert.deepStrictEqual(await page.getByRole("alert").allTextContents(), [
        "Enter an available date",
      ]);
    } finally {
      await browser.close();
      await server.close();
    }
  }, 60_000);

  it("reopens on the value after its calendar showed another month", async () => {
    const server = await createServer({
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
    const browser = await chromium.launch();
    try {
      await server.listen();
      const page = await browser.newPage();
      await page.goto(server.resolvedUrls?.local[0] ?? "");
      await page.locator("output").waitFor();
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

      await page.getByRole("button", { name: "Clear Start date" }).click();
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
