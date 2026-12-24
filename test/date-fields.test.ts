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
  isReadOnly = false,
) => {
  const page = await context.newPage();
  const query = new URLSearchParams({
    field,
    ...(place && { place }),
    ...(isReadOnly && { readOnly: "" }),
  });
  await page.goto(`${server.resolvedUrls?.local[0] ?? ""}?${query}`);
  await page.locator("output").waitFor({ state: "attached" });
  return page;
};

const dateBox = (page: Page) =>
  page.getByRole("textbox", { name: "Start", exact: true });

const send = (page: Page) => page.getByRole("button", { name: "Send" });

const appTogglesLoading = (page: Page) =>
  page.locator("#loading").dispatchEvent("input");

const appToggles = (page: Page, prop: "readOnly" | "disabled") =>
  page.locator(`#${prop}`).dispatchEvent("input");

const typeOver = async (page: Page, text: string) => {
  await dateBox(page).selectText();
  await page.keyboard.type(text);
};

const focusOnceSettled = async (page: Page) => {
  await page.waitForTimeout(300);
  return page.evaluate(
    () =>
      document.activeElement?.getAttribute("aria-label") ??
      (document.activeElement instanceof HTMLInputElement
        ? document.activeElement.labels?.[0]?.textContent
        : document.activeElement?.tagName),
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

  it.each(["date", "date-time"] as const)(
    "%s: keeps unreadable text on blur, and submits no old date for it",
    async (field) => {
      for (const leave of ["Tab", "press"] as const) {
        const page = await open(field, "form");
        await typeOver(page, "soon");
        await (leave === "Tab"
          ? page.keyboard.press("Tab")
          : send(page).click());
        await send(page).click();
        assert.strictEqual(await dateBox(page).inputValue(), "soon");
        assert.strictEqual(
          await dateBox(page).getAttribute("aria-invalid"),
          "true",
        );
        assert.deepStrictEqual(
          await page.getByRole("alert").allTextContents(),
          ["Invalid date"],
        );
        assert.strictEqual(await inForm(page), "value=2025-06-18 submits=[]");
        await page.close();
      }
    },
    60_000,
  );

  it.each(["date", "date-time"] as const)(
    "%s: retyping the date it holds shows no error, and Shift+Enter submits no old date",
    async (field) => {
      const page = await open(field, "form");
      await typeOver(page, "6/18/2025");
      await page.keyboard.press("Tab");
      assert.strictEqual(await dateBox(page).inputValue(), "06/18/2025");
      assert.isNull(await dateBox(page).getAttribute("aria-invalid"));
      await typeOver(page, "6/10/2025");
      await page.keyboard.press("Shift+Enter");
      assert.strictEqual(await inForm(page), "value=2025-06-18 submits=[]");
      assert.strictEqual(await dateBox(page).inputValue(), "6/10/2025");
    },
    60_000,
  );

  it.each(["date", "date-time"] as const)(
    "%s: clears any text at once, and an emptied box hands focus on",
    async (field) => {
      for (const text of ["", "soon", BEFORE_MIN, "6/10/2025"]) {
        const page = await open(field, "form");
        await typeOver(page, text);
        if (text === "") await page.keyboard.press("Backspace");
        await page.getByRole("button", { name: "Clear Start" }).click();
        assert.strictEqual(await focusOnceSettled(page), "Start", text);
        assert.strictEqual(await dateBox(page).inputValue(), "", text);
        assert.strictEqual(await inForm(page), "value=none submits=[]", text);
        assert.isNull(await dateBox(page).getAttribute("aria-invalid"));
        await page.close();
      }
      const page = await open(field, "form");
      await dateBox(page).selectText();
      await page.keyboard.press("Backspace");
      await page.keyboard.press("Tab");
      assert.strictEqual(
        await focusOnceSettled(page),
        field === "date" ? "Note" : "Start time",
      );
      assert.strictEqual(await inForm(page), "value=none submits=[]");
    },
    60_000,
  );

  it.each(["date", "date-time", "date-range"] as const)(
    "%s: draws no clear button while read-only",
    async (field) => {
      const clear = (page: Page) =>
        page.getByRole("button", { name: "Clear Start" });
      assert.strictEqual(await clear(await open(field)).count(), 1);
      assert.strictEqual(
        await clear(await open(field, undefined, true)).count(),
        0,
      );
    },
    60_000,
  );

  it.each(["date", "date-time"] as const)(
    "%s: keeps text and focus while it loads, takes no edits, and submits what it shows",
    async (field) => {
      for (const [text, value, shown, submits] of [
        ["6/10/2025", "2025-06-10", "06/10/2025", 1],
        ["soon", "2025-06-18", "soon", 0],
      ] as const) {
        const page = await open(field, "form");
        await typeOver(page, text);
        await appTogglesLoading(page);
        assert.strictEqual(await focusOnceSettled(page), "Start");
        await page.keyboard.type("9");
        assert.strictEqual(await dateBox(page).inputValue(), text);
        await page.getByRole("button", { name: "Open calendar" }).click({
          force: true,
        });
        await page.waitForTimeout(300);
        assert.isFalse(
          await page.getByRole("dialog", { name: "Choose date" }).isVisible(),
        );
        await send(page).click();
        assert.strictEqual(await dateBox(page).inputValue(), shown);
        const posts = field === "date" ? value : "undefined";
        assert.strictEqual(
          await inForm(page),
          `value=${value} submits=[${
            submits === 1 ? `posts=${posts} holds=${value}` : ""
          }]`,
        );
        await page.close();
      }
    },
    60_000,
  );

  it.each(["date", "date-time"] as const)(
    "%s: takes every key typed over refused text while it loads, until the box is left",
    async (field) => {
      const page = await open(field, "form");
      await typeOver(page, "soon");
      await page.keyboard.press("Tab");
      await appTogglesLoading(page);
      await typeOver(page, "6/16/2025");
      assert.strictEqual(await dateBox(page).inputValue(), "6/16/2025");
      await page.keyboard.press("Tab");
      assert.strictEqual(await dateBox(page).inputValue(), "06/16/2025");
      assert.strictEqual(await inForm(page), "value=2025-06-16 submits=[]");
      assert.isFalse(await dateBox(page).isEditable());
    },
    60_000,
  );

  it.each(["date", "date-time", "date-range"] as const)(
    "%s: picks no day while it loads, and keeps focus in its calendar",
    async (field) => {
      const page = await open(field);
      const start = page.getByRole("button", { name: /June 18, 2025/u });
      await page
        .getByRole("button", { name: /^(?:Open calendar|Start:)/u })
        .click();
      await focusOnceSettled(page);
      await start.focus();
      await appTogglesLoading(page);
      assert.include(await focusOnceSettled(page), "June 18, 2025");
      const before = await inForm(page);
      await page.keyboard.press("ArrowRight");
      await page.keyboard.press("Enter");
      assert.strictEqual(await inForm(page), before);
      await page.keyboard.press("Escape");
      if (field === "date-range") {
        const button = page.getByRole("button", { name: /^Start:/u });
        assert.include(await focusOnceSettled(page), "Start:");
        assert.strictEqual(await button.getAttribute("aria-disabled"), "true");
        await page.keyboard.press("Enter");
        await page.waitForTimeout(300);
        assert.isFalse(
          await page.getByRole("dialog", { name: /^Choose date/u }).isVisible(),
        );
      }
    },
    60_000,
  );

  it.each(["date", "date-time"] as const)(
    "%s: once read-only, shows, posts and submits its date, and brings refused text back after",
    async (field) => {
      const posts = `posts=${field === "date" ? "2025-06-18" : "undefined"} holds=2025-06-18`;
      const shown = async (page: Page) => [
        await dateBox(page).inputValue(),
        await dateBox(page).getAttribute("aria-invalid"),
      ];
      for (const place of ["form", "novalidate"] as const) {
        for (const text of ["soon", BEFORE_MIN, WEEKEND]) {
          const page = await open(field, place);
          await typeOver(page, text);
          await page.keyboard.press("Tab");
          await appToggles(page, "readOnly");
          await dateBox(page).press("Enter");
          assert.strictEqual(
            await inForm(page),
            `value=2025-06-18 submits=[${posts}]`,
          );
          await send(page).click();
          assert.strictEqual(
            await inForm(page),
            `value=2025-06-18 submits=[${posts}; ${posts}]`,
          );
          assert.deepStrictEqual(await shown(page), ["06/18/2025", null]);
          await appToggles(page, "readOnly");
          assert.deepStrictEqual(await shown(page), [text, "true"]);
          await appToggles(page, "disabled");
          assert.strictEqual(await dateBox(page).inputValue(), "06/18/2025");
          await appToggles(page, "disabled");
          assert.deepStrictEqual(await shown(page), [text, "true"]);
          await page.close();
        }
      }
      for (const text of ["soon", "6/10/2025", BEFORE_MIN]) {
        const page = await open(field, "form");
        await typeOver(page, text);
        await appToggles(page, "readOnly");
        await page.keyboard.press("Enter");
        assert.strictEqual(
          await inForm(page),
          `value=2025-06-18 submits=[${posts}]`,
        );
        assert.deepStrictEqual(await shown(page), ["06/18/2025", null]);
        await page.keyboard.press("Tab");
        await appToggles(page, "readOnly");
        assert.deepStrictEqual(await shown(page), ["06/18/2025", null]);

        await typeOver(page, text);
        await appToggles(page, "disabled");
        // The kit drops the text a moment after it is disabled.
        await page.waitForTimeout(300);
        await appToggles(page, "disabled");
        await dateBox(page).focus();
        await page.keyboard.press("Tab");
        assert.deepStrictEqual(await shown(page), ["06/18/2025", null]);
        await page.close();
      }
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

  it.each(["date", "date-time"] as const)(
    "%s: a press outside its calendar leaves the dialog around it open",
    async (field) => {
      const page = await open(field, "dialog");
      const calendar = page.getByRole("dialog", { name: "Choose date" });
      const dialog = page.getByRole("dialog", { name: "Booking" });
      await page.getByRole("button", { name: "Open calendar" }).click();
      await calendar.waitFor();
      await focusOnceSettled(page);
      const pressBackdrop = () => page.mouse.click(5, 5);
      await pressBackdrop();
      await calendar.waitFor({ state: "hidden" });
      await page.waitForTimeout(300);
      assert.isTrue(await dialog.isVisible());
      await pressBackdrop();
      await dialog.waitFor({ state: "hidden" });
    },
    60_000,
  );
});
