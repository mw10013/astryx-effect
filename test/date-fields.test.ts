import path from "node:path";

import { afterAll, assert, beforeAll, describe, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import {
  type Browser,
  type BrowserContext,
  chromium,
  type Page,
} from "playwright";
import { build, type PluginOption, preview, type PreviewServer } from "vite";

const CLIENT = path.join(import.meta.dirname, "date-fields-client");
const OUT = path.join(
  import.meta.dirname,
  "../node_modules/.vite/date-fields/dist",
);

const BEFORE_MIN = "5/2/2025";
const WEEKEND = "6/7/2025";

let server: PreviewServer;
let browser: Browser;
let context: BrowserContext;

beforeAll(async () => {
  await build({
    configFile: false,
    root: CLIENT,
    logLevel: "silent",
    build: { outDir: OUT, emptyOutDir: true, minify: false, target: "esnext" },
    plugins: [
      stylex.vite({ dev: false, classNamePrefix: "app" }) as PluginOption,
    ],
  });
  server = await preview({
    configFile: false,
    root: CLIENT,
    logLevel: "silent",
    build: { outDir: OUT },
    preview: { port: 0, host: "127.0.0.1" },
  });
  browser = await chromium.launch();
  context = await browser.newContext({ hasTouch: true });
}, 60_000);

afterAll(async () => {
  await browser?.close();
  await server?.close();
});

const open = async (
  field: "date" | "date-time" | "date-range" | "calendar",
  place?: "form" | "novalidate" | "dialog",
) => {
  const page = await context.newPage();
  const query = new URLSearchParams({ field, ...(place && { place }) });
  await page.goto(`${server.resolvedUrls?.local[0] ?? ""}?${query}`);
  await page.locator("output").waitFor({ state: "attached" });
  return page;
};

const dateBox = (page: Page) =>
  page.getByRole("textbox", { name: "Start", exact: true });

const typeOver = async (page: Page, text: string) => {
  await dateBox(page).selectText();
  await page.keyboard.type(text);
};

const focusOnceSettled = async (page: Page) => {
  await page.waitForTimeout(300);
  return page.evaluate(
    () =>
      document.activeElement?.getAttribute("aria-label") ??
      document.activeElement?.tagName,
  );
};

const inForm = (page: Page) => page.locator("output").textContent();

describe("date fields", () => {
  it.each(["date", "date-time"] as const)(
    "%s: replaces a selected date as each key is typed",
    async (field) => {
      const page = await open(field);
      await typeOver(page, "6/10/2025");
      assert.strictEqual(await dateBox(page).inputValue(), "6/10/2025");
      await page.keyboard.press("Tab");
      assert.include(await inForm(page), "value=2025-06-10");

      await typeOver(page, BEFORE_MIN);
      await page.keyboard.press("Enter");
      await typeOver(page, "6/11/2025");
      assert.strictEqual(await dateBox(page).inputValue(), "6/11/2025");
    },
    60_000,
  );

  it.each(["date", "date-time"] as const)(
    "%s: submits no form while it shows a refused date",
    async (field) => {
      for (const refused of [BEFORE_MIN, WEEKEND]) {
        const page = await open(field, "form");
        const nothingSent = "value=2025-06-18 submits=[]";
        const isValid = () =>
          page
            .locator("form")
            .evaluate((form: HTMLFormElement) => form.checkValidity());

        await typeOver(page, refused);
        await page.keyboard.press("Enter");
        assert.strictEqual(await inForm(page), nothingSent);
        assert.isFalse(await isValid());
        await page.keyboard.press("Enter");
        assert.strictEqual(await inForm(page), nothingSent);
        await page.getByRole("button", { name: "Send" }).press("Enter");
        assert.strictEqual(await inForm(page), nothingSent);
        await page.getByRole("button", { name: "Send" }).click();
        assert.strictEqual(await inForm(page), nothingSent);
        await page.getByRole("textbox", { name: "Note" }).press("Enter");
        assert.strictEqual(await inForm(page), nothingSent);

        await typeOver(page, "6/10/2025");
        await page.keyboard.press("Enter");
        assert.strictEqual(await inForm(page), "value=2025-06-10 submits=[]");
        assert.isTrue(await isValid());
        await page.keyboard.press("Enter");
        assert.strictEqual(
          await inForm(page),
          `value=2025-06-10 submits=[posts=${
            field === "date" ? "2025-06-10" : "undefined"
          } holds=2025-06-10]`,
        );
      }
    },
    60_000,
  );

  it.each(["date", "date-time"] as const)(
    "%s: holds Enter on text that isn't a date",
    async (field) => {
      const page = await open(field, "form");
      await typeOver(page, "soon");
      await page.keyboard.press("Enter");
      await page.keyboard.press("Enter");
      assert.strictEqual(await inForm(page), "value=2025-06-18 submits=[]");
      assert.strictEqual(await dateBox(page).inputValue(), "soon");
    },
    60_000,
  );

  it("date: posts a refused date's text, not the old date, where a form skips the browser's checks", async () => {
    const page = await open("date", "novalidate");
    await typeOver(page, BEFORE_MIN);
    await page.keyboard.press("Enter");
    assert.strictEqual(await inForm(page), "value=2025-06-18 submits=[]");
    await page.getByRole("button", { name: "Send" }).press("Enter");
    assert.strictEqual(
      await inForm(page),
      `value=2025-06-18 submits=[posts=${BEFORE_MIN} holds=2025-06-18]`,
    );
  }, 60_000);

  it.each(["calendar", "date", "date-time", "date-range"] as const)(
    "%s: keeps focus on a month button at the last month it allows",
    async (field) => {
      for (const place of [undefined, "dialog"] as const) {
        const page = await open(field, place);
        const popup = page.getByRole("dialog", { name: /^Choose date/u });
        if (field !== "calendar") {
          await page
            .getByRole("button", { name: /^(?:Open calendar|Start:)/u })
            .click();
          await popup.waitFor();
          await focusOnceSettled(page);
        }
        for (const [step, press] of [
          ["Next month", "click"],
          ["Previous month", "Enter"],
        ] as const) {
          const button = page.getByRole("button", { name: step });
          for (let i = 0; i < 4 && (await button.isEnabled()); i++) {
            await (press === "click" ? button.click() : button.press(press));
          }
          assert.isTrue(await button.isDisabled());
          assert.strictEqual(
            await focusOnceSettled(page),
            step,
            `${press} ${place ?? "page"}`,
          );
        }
        if (field !== "calendar") {
          await page.keyboard.press("Escape");
          await page.waitForTimeout(300);
          assert.isFalse(await popup.isVisible());
        }
        await page.close();
      }
    },
    60_000,
  );

  it.each(["date", "date-time"] as const)(
    "%s: focuses the day typed when a press opens the calendar at once",
    async (field) => {
      for (const place of [undefined, "dialog"] as const) {
        for (const press of ["click", "tap"] as const) {
          const page = await open(field, place);
          const popup = page.getByRole("dialog", { name: "Choose date" });
          await dateBox(page).fill("");
          // Two months on, so the grid shown before has no such day.
          await page.keyboard.type("8/13/2025");
          await page.getByRole("button", { name: "Open calendar" })[press]();
          assert.strictEqual(
            await focusOnceSettled(page),
            "Wednesday, August 13, 2025, selected",
            `${press} ${place ?? "page"}`,
          );
          await page.keyboard.press("Escape");
          await page.waitForTimeout(300);
          assert.isFalse(await popup.isVisible());
          await page.close();
        }
      }
    },
    60_000,
  );
});
