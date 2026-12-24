import path from "node:path";

import { assert, describe, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import { chromium, type Locator, type Page } from "playwright";
import { createServer } from "vite";

const withPage = async (
  journey: (page: Page) => Promise<void>,
  place = "",
  fieldProp = "",
) => {
  const server = await createServer({
    configFile: false,
    root: path.join(import.meta.dirname, "typeahead-client"),
    cacheDir: path.join(import.meta.dirname, "../node_modules/.vite/typeahead"),
    server: { port: 0, host: "127.0.0.1" },
    logLevel: "silent",
    plugins: [stylex.vite({ dev: true, classNamePrefix: "app" })],
  });
  const browser = await chromium.launch();
  try {
    await server.listen();
    const page = await browser.newPage();
    await page.goto(
      `${server.resolvedUrls?.local[0] ?? ""}?place=${place}&fieldProp=${fieldProp}`,
    );
    await page.locator("output").waitFor();
    await journey(page);
  } finally {
    await browser.close();
    await server.close();
  }
};

const isOpenAfterDraw = async (field: Locator) => {
  await field.evaluate(
    () =>
      new Promise<void>((resolve) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            resolve();
          });
        });
      }),
  );
  return (await field.getAttribute("aria-expanded")) === "true";
};

describe("Typeahead keyboard", () => {
  it(
    "closes on Escape, and picks the highlighted item with the arrow keys and Enter",
    () =>
      withPage(async (page) => {
        const output = page.locator("output");
        const field = page.getByRole("combobox", { name: "City", exact: true });
        const list = page.getByRole("listbox");

        // Escape closes the list the typing opened, and picks nothing.
        await field.click();
        await field.pressSequentially("lo");
        await list.waitFor();
        await page.keyboard.press("Escape");
        await list.waitFor({ state: "hidden" });
        assert.strictEqual(await output.textContent(), "picked=none");

        // "a" leaves Paris and San Francisco; the first is highlighted, so
        // ArrowDown moves to the second and Enter picks it.
        await field.fill("");
        await field.pressSequentially("a");
        await list.waitFor();
        await page.keyboard.press("ArrowDown");
        await page.keyboard.press("Enter");
        await page.waitForFunction(
          () => document.querySelector("output")?.textContent === "picked=sfo",
        );
        assert.strictEqual(await field.inputValue(), "San Francisco");
        await list.waitFor({ state: "hidden" });
      }),
    60_000,
  );

  it(
    "picks the first match with Enter right after typing",
    () =>
      withPage(async (page) => {
        const field = page.getByRole("combobox", { name: "City", exact: true });
        const list = page.getByRole("listbox");

        await field.click();
        await field.pressSequentially("par");
        await list.waitFor();
        await page.keyboard.press("Enter");
        await list
          .waitFor({ state: "hidden", timeout: 2000 })
          .catch(() => undefined);
        assert.strictEqual(
          await page.locator("output").textContent(),
          "picked=par",
        );
        assert.strictEqual(await field.inputValue(), "Paris");
      }),
    60_000,
  );

  it.each(["form", "dialog"])(
    "in a %s, Enter with no row highlighted keeps the list open and the text",
    (place) =>
      withPage(async (page) => {
        const field = page.getByRole("combobox", {
          name: "Browsed city",
          exact: true,
        });
        await field.click();
        await page.getByRole("listbox").waitFor();
        await page.keyboard.press("Enter");
        assert.isTrue(await isOpenAfterDraw(field));

        await page.keyboard.type("zzz");
        await page.getByText("No results found", { exact: true }).waitFor();
        await page.keyboard.press("Enter");
        assert.isTrue(await isOpenAfterDraw(field));
        assert.strictEqual(await field.inputValue(), "zzz");

        for (let i = 0; i < 3; i++) await page.keyboard.press("Backspace");
        await page.keyboard.type("par");
        await page
          .getByRole("option", { name: "London", exact: true })
          .waitFor({ state: "detached" });
        await page.keyboard.press("Enter");
        await page.waitForFunction(
          () => document.querySelector("output")?.textContent === "picked=par",
        );
        assert.isFalse(await isOpenAfterDraw(field));
        assert.strictEqual(await field.inputValue(), "Paris");
      }, place),
    60_000,
  );

  it.each(["form", "dialog"])(
    "in a %s, Enter submits the form only while the list is closed and no value shows",
    (place) =>
      withPage(async (page) => {
        const field = page.getByRole("combobox", {
          name: "Browsed city",
          exact: true,
        });
        const submitsAfter = async (key: string) => {
          await page.keyboard.press(key);
          await isOpenAfterDraw(field);
          return page.locator("#submits").textContent();
        };

        await field.click();
        await page.getByRole("listbox").waitFor();
        assert.strictEqual(await submitsAfter("Enter"), "submits=0");
        assert.strictEqual(await submitsAfter("Shift+Enter"), "submits=0");

        await page.keyboard.type("zzz");
        await page.getByText("No results found", { exact: true }).waitFor();
        assert.strictEqual(await submitsAfter("Enter"), "submits=0");

        await page.keyboard.press("Escape");
        await page.getByRole("listbox").waitFor({ state: "hidden" });
        assert.strictEqual(await submitsAfter("Enter"), "submits=1");

        await page.keyboard.type("par");
        await page
          .getByRole("option", { name: "London", exact: true })
          .waitFor({ state: "detached" });
        assert.strictEqual(await submitsAfter("Enter"), "submits=1");
        assert.strictEqual(
          await page.locator("output").textContent(),
          "picked=par",
        );
      }, place),
    60_000,
  );

  it.each(["Enter", "mouse"])(
    "after a pick by %s, Enter edits the value instead of submitting",
    (pick) =>
      withPage(async (page) => {
        const field = page.getByRole("combobox", {
          name: "Browsed city",
          exact: true,
        });
        await field.click();
        await page.keyboard.type("par");
        const paris = page.getByRole("option", { name: "Paris", exact: true });
        await paris.waitFor();
        await (pick === "Enter" ? page.keyboard.press("Enter") : paris.click());
        await page.getByRole("listbox").waitFor({ state: "hidden" });

        await page.keyboard.press("Enter");
        const isOpen = await isOpenAfterDraw(field);
        assert.strictEqual(
          await page.locator("#submits").textContent(),
          "submits=0",
        );
        assert.isTrue(isOpen);
        assert.strictEqual(await field.inputValue(), "Paris");
      }, "form"),
    60_000,
  );

  it.each([
    { pick: "Enter", place: "form", fieldProp: "name" },
    { pick: "mouse", place: "form", fieldProp: "name" },
    { pick: "Enter", place: "dialog", fieldProp: "name" },
    { pick: "mouse", place: "dialog", fieldProp: "name" },
    { pick: "Enter", place: "form", fieldProp: "required" },
    { pick: "Enter", place: "form", fieldProp: "startIconWhileEmpty" },
  ])(
    "in a $place with `$fieldProp`, keeps focus on a pick by $pick, an edit and Escape",
    ({ pick, place, fieldProp }) =>
      withPage(
        async (page) => {
          const output = page.locator("output");
          const field = page.getByRole("combobox", {
            name: "Browsed city",
            exact: true,
          });
          const isFocusedAfterDraw = async () => {
            await isOpenAfterDraw(field);
            return field.evaluate((input) => input === document.activeElement);
          };
          const london = page.getByRole("option", {
            name: "London",
            exact: true,
          });
          const pickLondon = async () => {
            await page.keyboard.type("lon");
            await page
              .getByRole("option", { name: "Paris", exact: true })
              .waitFor({ state: "detached" });
            await (pick === "Enter"
              ? page.keyboard.press("Enter")
              : london.click());
            await london.waitFor({ state: "hidden" });
          };

          await field.click();
          await pickLondon();
          assert.strictEqual(await output.textContent(), "picked=lon");
          assert.isTrue(await isFocusedAfterDraw(), "after the pick");

          await field.click();
          assert.isTrue(await isFocusedAfterDraw(), "after a press");
          await page.keyboard.press("End");
          await page.keyboard.press("Backspace");
          assert.strictEqual(await field.inputValue(), "Londo");
          await page.keyboard.press("Enter");
          await london.waitFor({ state: "hidden" });

          await page.keyboard.press("End");
          await page.keyboard.type("x");
          assert.isTrue(await isFocusedAfterDraw(), "after typing");
          assert.strictEqual(await field.inputValue(), "Londonx");

          await page.keyboard.press("Escape");
          assert.isTrue(await isFocusedAfterDraw(), "after Escape");
          assert.strictEqual(
            await field.getAttribute("aria-expanded"),
            "false",
          );

          const picked = await output.textContent();
          assert.notStrictEqual(picked, "picked=none");
          await page.keyboard.press("Escape");
          assert.isTrue(await isFocusedAfterDraw(), "after a second Escape");
          assert.strictEqual(await output.textContent(), picked);
        },
        place,
        fieldProp,
      ),
    60_000,
  );

  it(
    "Enter on a read-only value submits the form",
    () =>
      withPage(async (page) => {
        const field = page.getByRole("combobox", {
          name: "Browsed city",
          exact: true,
        });
        await field.focus();
        for (const submits of ["submits=1", "submits=2"]) {
          await page.keyboard.press("Enter");
          assert.isFalse(await isOpenAfterDraw(field));
          assert.strictEqual(
            await page.locator("#submits").textContent(),
            submits,
          );
        }
      }, "read-only"),
    60_000,
  );

  it(
    "Enter on a query too short to open the list submits nothing, and leaving puts the value back",
    () =>
      withPage(async (page) => {
        const field = page.getByRole("combobox", {
          name: "Browsed city",
          exact: true,
        });
        const enter = async () => {
          await page.keyboard.press("Enter");
          await isOpenAfterDraw(field);
          return page.locator("#submits").textContent();
        };
        await field.focus();
        await page.keyboard.press("ControlOrMeta+a");
        await page.keyboard.type("L");
        assert.isFalse(await isOpenAfterDraw(field));
        assert.strictEqual(await enter(), "submits=0");
        assert.strictEqual(await field.inputValue(), "L");

        await page.keyboard.press("Escape");
        await isOpenAfterDraw(field);
        assert.strictEqual(await field.inputValue(), "Paris");
      }, "short-query"),
    60_000,
  );

  it(
    "closes on a press outside after an Enter that picked nothing",
    () =>
      withPage(async (page) => {
        const field = page.getByRole("combobox", { name: "City", exact: true });
        await field.click();
        await page.keyboard.type("zzz");
        await page.getByText("No results found", { exact: true }).waitFor();
        await page.keyboard.press("Enter");
        assert.isTrue(await isOpenAfterDraw(field));
        await page.locator("output").click();
        assert.isFalse(await isOpenAfterDraw(field));
        assert.strictEqual(
          await page.locator("output").textContent(),
          "picked=none",
        );
      }),
    60_000,
  );

  it(
    "in a popover, Escape closes the popover, not the page's Escape shortcut",
    () =>
      withPage(async (page) => {
        const field = page.getByRole("combobox", {
          name: "Browsed city",
          exact: true,
        });
        const shortcuts = page.locator("#shortcuts");

        await field.click();
        await page.keyboard.press("Escape");
        await field
          .waitFor({ state: "hidden", timeout: 2000 })
          .catch(() => undefined);
        assert.strictEqual(await shortcuts.textContent(), "shortcuts=0");
        assert.isFalse(await field.isVisible());

        await page.keyboard.press("Escape");
        await page.waitForFunction(
          () =>
            document.querySelector("#shortcuts")?.textContent === "shortcuts=1",
        );
      }, "popover"),
    60_000,
  );

  it(
    "the page hears one press of Escape once",
    () =>
      withPage(async (page) => {
        const field = page.getByRole("combobox", {
          name: "Browsed city",
          exact: true,
        });
        await field.click();
        await page.getByRole("listbox").waitFor();
        await page.keyboard.press("Escape");
        await page.getByRole("listbox").waitFor({ state: "hidden" });

        const heard = await page.evaluateHandle(() => {
          const events: string[] = [];
          document.addEventListener(
            "keydown",
            ({ key, isTrusted, target }) => {
              events.push(
                `${key} trusted=${String(isTrusted)} on ${target instanceof Element ? target.tagName : "none"}`,
              );
            },
            { capture: true },
          );
          return events;
        });
        await page.keyboard.press("Escape");
        assert.deepStrictEqual(await heard.jsonValue(), [
          "Escape trusted=true on INPUT",
        ]);
      }, "form"),
    60_000,
  );

  // Fails until the kit's Combobox takes `autoHighlight: "always"`
  // (Effect-TS/effect#11558): a list opened by focus starts with nothing
  // highlighted, so Enter picks nothing. Once this passes, pass
  // `"always"` from src/Typeahead.ts when `hasEntriesOnFocus` is set, make this
  // a plain `it`, and drop the `typeahead-entries-on-focus` expectedDiff.
  it.fails(
    "with hasEntriesOnFocus, picks the first entry with Enter right after focus",
    () =>
      withPage(async (page) => {
        const field = page.getByRole("combobox", {
          name: "Nearby city",
          exact: true,
        });
        const list = page.getByRole("listbox");

        await field.focus();
        await list.waitFor();
        await page.keyboard.press("Enter");
        await list
          .waitFor({ state: "hidden", timeout: 2000 })
          .catch(() => undefined);
        assert.strictEqual(
          await page.locator("output").textContent(),
          "picked=nyc",
        );
        assert.strictEqual(await field.inputValue(), "New York");
      }),
    60_000,
  );
});
