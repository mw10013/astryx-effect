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

const CLIENT = path.join(import.meta.dirname, "time-input-form-client");
const OUT = path.join(
  import.meta.dirname,
  "../node_modules/.vite/time-input-form/dist",
);

const TOO_LATE = "7:00 pm";
const FIELDS = ["time", "date-time"] as const;
type Field = (typeof FIELDS)[number];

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
  context = await browser.newContext();
}, 60_000);

afterAll(async () => {
  await browser?.close();
  await server?.close();
});

const open = async (
  field: Field,
  place: "form" | "novalidate" | "dialog" | "group",
) => {
  const page = await context.newPage();
  const query = new URLSearchParams({ field, place });
  await page.goto(`${server.resolvedUrls?.local[0] ?? ""}?${query}`);
  await page.locator("output").waitFor({ state: "attached" });
  return page;
};

const timeBox = (page: Page) =>
  page.getByRole("textbox", { name: "Start time", exact: true });
const send = (page: Page) => page.getByRole("button", { name: "Send" });

const appTogglesLoading = (page: Page) =>
  page.locator("#loading").dispatchEvent("input");

const typeOver = async (page: Page, text: string) => {
  await timeBox(page).selectText();
  await page.keyboard.type(text);
};

const seen = async (page: Page) => ({
  output: await page.locator("output").textContent(),
  text: await timeBox(page).inputValue(),
  ariaInvalid: await timeBox(page).getAttribute("aria-invalid"),
  alerts: await page.getByRole("alert").allTextContents(),
});

const refused = {
  output: "value=10:30 submits=[]",
  text: TOO_LATE,
  ariaInvalid: "true",
  alerts: ["Invalid time"],
};
const accepted = { ariaInvalid: null, alerts: [] };

const submitLog = (field: Field, time: string) =>
  field === "time" ? `posts=${time} holds=${time}` : `holds=${time}`;

describe("time fields in a form", () => {
  it.each(FIELDS)(
    "%s: keeps a time out of range on Enter, shows it as invalid, and submits no form",
    async (field) => {
      for (const place of ["form", "dialog"] as const) {
        const page = await open(field, place);
        await typeOver(page, TOO_LATE);
        await page.keyboard.press("Enter");
        assert.deepStrictEqual(await seen(page), refused);
        await page.keyboard.press("Enter");
        assert.deepStrictEqual(await seen(page), refused);
        await send(page).click();
        await send(page).press("Enter");
        await page.getByRole("textbox", { name: "Note" }).press("Enter");
        assert.deepStrictEqual(await seen(page), refused);
        assert.isFalse(
          await page
            .locator("form")
            .evaluate((form: HTMLFormElement) => form.checkValidity()),
        );

        await typeOver(page, "2:00 pm");
        assert.deepStrictEqual(await seen(page), {
          ...accepted,
          output: "value=10:30 submits=[]",
          text: "2:00 pm",
        });
        await page.keyboard.press("Enter");
        assert.deepStrictEqual(await seen(page), {
          ...accepted,
          output: `value=14:00 submits=[${submitLog(field, "14:00")}]`,
          text: "2:00 PM",
        });
        await page.close();
      }
    },
    60_000,
  );

  it.each(FIELDS)(
    "%s: keeps a time out of range on blur, by key and by a press on the submit button",
    async (field) => {
      for (const leave of ["Tab", "press"] as const) {
        const page = await open(field, "form");
        await typeOver(page, TOO_LATE);
        await (leave === "Tab"
          ? page.keyboard.press("Tab")
          : send(page).click());
        assert.deepStrictEqual(await seen(page), refused, leave);
        await send(page).click();
        assert.deepStrictEqual(await seen(page), refused, leave);
        await page.close();
      }
    },
    60_000,
  );

  it.each(FIELDS)(
    "%s: holds Enter on a refused time where a form skips the browser's checks",
    async (field) => {
      const page = await open(field, "novalidate");
      await typeOver(page, TOO_LATE);
      await page.keyboard.press("Enter");
      await page.keyboard.press("Enter");
      assert.deepStrictEqual(await seen(page), refused);
      await send(page).click();
      assert.deepStrictEqual(await seen(page), {
        ...refused,
        output: `value=10:30 submits=[${
          field === "time" ? `posts=${TOO_LATE} holds=10:30` : "holds=10:30"
        }]`,
      });

      await typeOver(page, "2:00 pm");
      await page.keyboard.press("Enter");
      assert.include(
        (await seen(page)).output,
        `; ${submitLog(field, "14:00")}]`,
      );
    },
    60_000,
  );

  it.each(FIELDS)(
    "%s: submits a valid time on the first Enter, however it is spelled",
    async (field) => {
      for (const [text, time] of [
        ["2:00 pm", "14:00"],
        ["2:00PM", "14:00"],
        ["14:00", "14:00"],
        ["9:00", "09:00"],
        ["12:15 pm", "12:15"],
        ["10:30", "10:30"],
      ] as const) {
        const page = await open(field, "form");
        await typeOver(page, text);
        await page.keyboard.press("Enter");
        assert.strictEqual(
          (await seen(page)).output,
          `value=${time} submits=[${submitLog(field, time)}]`,
          text,
        );
        await page.close();
      }
    },
    60_000,
  );

  it.each(FIELDS)(
    "%s: keeps text that isn't a time, shows it as invalid, and never submits the old time",
    async (field) => {
      for (const place of ["form", "novalidate"] as const) {
        for (const text of ["soon", "3pm", "13:00 pm", "10:30:15"]) {
          const page = await open(field, place);
          await typeOver(page, text);
          await page.keyboard.press("Enter");
          await page.keyboard.press("Enter");
          const held = { ...refused, text };
          assert.deepStrictEqual(await seen(page), held);
          await page.keyboard.press("Tab");
          assert.deepStrictEqual(await seen(page), held);
          await page.close();

          const other = await open(field, place);
          await typeOver(other, text);
          await send(other).press("Enter");
          const posted =
            field === "time" ? `posts=${text} holds=10:30` : "holds=10:30";
          assert.deepStrictEqual(await seen(other), {
            ...held,
            output: `value=10:30 submits=[${place === "form" ? "" : posted}]`,
          });
          await other.close();
        }
      }
    },
    60_000,
  );

  it.each(FIELDS)(
    "%s: takes a time the kit reads with spaces around its colon",
    async (field) => {
      for (const text of ["2 : 00 pm", "10 : 30 am"]) {
        const page = await open(field, "form");
        await typeOver(page, text);
        await page.keyboard.press("Tab");
        const { ariaInvalid, text: shown } = await seen(page);
        assert.isNull(ariaInvalid);
        assert.strictEqual(
          shown,
          text.startsWith("2") ? "2:00 PM" : "10:30 AM",
        );
        await page.close();
      }
    },
    60_000,
  );

  it.each(FIELDS)(
    "%s: submits nothing on Enter with a modifier key while typed text is unstored",
    async (field) => {
      const page = await open(field, "form");
      await typeOver(page, "2:00 pm");
      await page.keyboard.press("Shift+Enter");
      const { output, text } = await seen(page);
      assert.strictEqual(output, "value=10:30 submits=[]");
      assert.strictEqual(text, "2:00 pm");
      await page.keyboard.press("Enter");
      await page.keyboard.press("Shift+Enter");
      const log = submitLog(field, "14:00");
      assert.strictEqual(
        (await seen(page)).output,
        `value=14:00 submits=[${log}; ${log}]`,
      );
    },
    60_000,
  );

  it.each(FIELDS)(
    "%s: steps from the typed time, and on from there",
    async (field) => {
      const page = await open(field, "form");
      await typeOver(page, "2:00 pm");
      for (const [key, time, text] of [
        ["ArrowUp", "14:01", "2:01 PM"],
        ["ArrowUp", "14:02", "2:02 PM"],
        ["ArrowDown", "14:01", "2:01 PM"],
      ] as const) {
        await page.keyboard.press(key);
        assert.deepStrictEqual(await seen(page), {
          ...accepted,
          output: `value=${time} submits=[]`,
          text,
        });
      }
    },
    60_000,
  );

  it.each(FIELDS)(
    "%s: keeps typed text and focus as the app starts loading",
    async (field) => {
      const page = await open(field, "form");
      await typeOver(page, "2:00 pm");
      await appTogglesLoading(page);
      assert.isTrue(
        await timeBox(page).evaluate((box) => box === document.activeElement),
      );
      assert.strictEqual(await timeBox(page).inputValue(), "2:00 pm");
      await page.keyboard.press("ArrowUp");
      const time = field === "time" ? "14:01" : "14:00";
      await send(page).click();
      assert.strictEqual(
        (await seen(page)).output,
        `value=${time} submits=[${submitLog(field, time)}]`,
      );
    },
    60_000,
  );

  it("time: submits an emptied field, and clears a refused time's error", async () => {
    const page = await open("time", "form");
    await typeOver(page, TOO_LATE);
    await page.keyboard.press("Enter");
    await timeBox(page).selectText();
    await page.keyboard.press("Backspace");
    await page.keyboard.press("Enter");
    assert.deepStrictEqual(await seen(page), {
      ...accepted,
      output: "value=none submits=[posts= holds=none]",
      text: "",
    });
  }, 60_000);

  it("date-time: brings the time back when its box is emptied, and submits on the next Enter", async () => {
    const page = await open("date-time", "form");
    await timeBox(page).selectText();
    await page.keyboard.press("Backspace");
    await page.keyboard.press("Enter");
    const back = {
      ...accepted,
      output: "value=10:30 submits=[]",
      text: "10:30 AM",
    };
    assert.deepStrictEqual(await seen(page), back);
    await page.keyboard.press("Enter");
    assert.strictEqual(
      (await seen(page)).output,
      "value=10:30 submits=[holds=10:30]",
    );
  }, 60_000);

  it.each(FIELDS)(
    "%s: takes a refused time away on an arrow step and the clear button",
    async (field) => {
      const page = await open(field, "form");
      await typeOver(page, TOO_LATE);
      await page.keyboard.press("Enter");
      await page.keyboard.press("ArrowUp");
      assert.deepStrictEqual(await seen(page), {
        ...accepted,
        output: "value=10:31 submits=[]",
        text: "10:31 AM",
      });

      await typeOver(page, TOO_LATE);
      await page.keyboard.press("Enter");
      await page.getByRole("button", { name: /^Clear/u }).click();
      assert.deepStrictEqual(await seen(page), {
        ...accepted,
        output: "value=none submits=[]",
        text: "",
      });
    },
    60_000,
  );

  it("date-time: marks only the box it refused", async () => {
    const page = await open("date-time", "form");
    const dateBox = page.getByRole("textbox", { name: "Start", exact: true });
    await typeOver(page, TOO_LATE);
    await page.keyboard.press("Enter");
    assert.isNull(await dateBox.getAttribute("aria-invalid"));

    await dateBox.selectText();
    await page.keyboard.type("6/19/2025");
    await page.keyboard.press("Enter");
    assert.strictEqual(await dateBox.getAttribute("aria-invalid"), "true");
    assert.deepStrictEqual(await seen(page), {
      ...refused,
      alerts: ["Enter a date from 06/18/2025 to 06/18/2025"],
    });

    await dateBox.selectText();
    await page.keyboard.type("6/18/2025");
    await page.keyboard.press("Enter");
    assert.isNull(await dateBox.getAttribute("aria-invalid"));
    assert.deepStrictEqual(await seen(page), refused);
  }, 60_000);

  it("time: announces a refused time in an `InputGroup`", async () => {
    const page = await open("time", "group");
    const box = page.getByRole("textbox", { name: "Shift Start time" });
    await box.selectText();
    await page.keyboard.type(TOO_LATE);
    await page.keyboard.press("Enter");
    assert.strictEqual(await box.inputValue(), TOO_LATE);
    assert.strictEqual(await box.getAttribute("aria-invalid"), "true");
    assert.deepStrictEqual(await page.getByRole("alert").allTextContents(), [
      "Invalid time",
    ]);
  }, 60_000);
});
