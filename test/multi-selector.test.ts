import path from "node:path";

import { assert, describe, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import { chromium, type Locator, type Page } from "playwright";
import { createServer } from "vite";

const withPage = async (journey: (page: Page) => Promise<void>) => {
  const server = await createServer({
    configFile: false,
    root: path.join(import.meta.dirname, "multi-selector-client"),
    cacheDir: path.join(
      import.meta.dirname,
      "../node_modules/.vite/multi-selector",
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
    await journey(page);
  } finally {
    await browser.close();
    await server.close();
  }
};

const outputIs = (page: Page, text: string) =>
  page.waitForFunction(
    (expected) => document.querySelector("output")?.textContent === expected,
    text,
    { timeout: 2000 },
  );

const twoFrames = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            resolve();
          });
        });
      }),
  );

const searchFocused = (page: Page) =>
  page.waitForFunction(
    () =>
      document.activeElement?.getAttribute("aria-label") === "Search options",
  );

const hasFocus = (locator: Locator) =>
  locator.evaluate((element) => element === document.activeElement);

describe("MultiSelector", () => {
  it(
    "shows two picked options as badges, and selects all and clears",
    () =>
      withPage(async (page) => {
        const trigger = page.getByRole("combobox", {
          name: "Tags",
          exact: true,
        });
        const badges = page
          .locator(".astryx-multi-selector")
          .first()
          .locator(".astryx-badge");
        const list = page.getByRole("listbox");
        const option = (name: string | RegExp) =>
          page.getByRole("option", { name, exact: typeof name === "string" });

        // Each pick toggles its option and leaves the list open.
        await trigger.click();
        await list.waitFor();
        await option("Sale").click();
        await option("Gift idea").click();
        await outputIs(page, "tags=sale,gift");
        assert.deepStrictEqual(await badges.allTextContents(), [
          "Sale",
          "Gift idea",
        ]);
        assert.isTrue(await list.isVisible());

        // Select all adds every enabled option; again, it clears them.
        await option(/^Select all/u).click();
        await outputIs(page, "tags=sale,gift,new");
        assert.deepStrictEqual(await badges.allTextContents(), [
          "Sale",
          "Gift idea",
          "New arrival",
        ]);
        await option(/^Select all/u).click();
        await outputIs(page, "tags=");

        // The clear button empties the selection.
        await option("New arrival").click();
        await outputIs(page, "tags=new");
        await page.keyboard.press("Escape");
        await list.waitFor({ state: "hidden" });
        await page.getByRole("button", { name: "Clear all Tags" }).click();
        await outputIs(page, "tags=");
        assert.strictEqual(await badges.count(), 0);
      }),
    60_000,
  );

  it(
    "with search, selects all of the options the query matches",
    () =>
      withPage(async (page) => {
        await page
          .getByRole("combobox", { name: "Searched tags", exact: true })
          .click();
        const search = page.getByRole("combobox", { name: "Search options" });
        await search.waitFor();
        await search.pressSequentially("gi");
        await page
          .getByRole("option", { name: "Gift idea", exact: true })
          .waitFor();
        assert.deepStrictEqual(
          await page.getByRole("option").allTextContents(),
          ["Select all", "Gift idea"],
        );
        await page.getByRole("option", { name: /^Select all/u }).click();
        await outputIs(page, "tags=gift");
      }),
    60_000,
  );

  it(
    "with create, Enter on a new query creates it, and an existing label offers no create row",
    () =>
      withPage(async (page) => {
        await page
          .getByRole("combobox", { name: "New tags", exact: true })
          .click();
        const search = page.getByRole("combobox", { name: "Search options" });
        const options = page.getByRole("option");
        await search.waitFor();

        // A query no label equals shows the create row first; Enter picks it.
        await search.pressSequentially("Linen");
        await page
          .getByRole("option", { name: 'Create "Linen"', exact: true })
          .waitFor();
        assert.deepStrictEqual(await options.allTextContents(), [
          'Create "Linen"',
        ]);
        await page.keyboard.press("Enter");
        await outputIs(page, "tags=Linen");

        // The search clears, and the option the app added shows selected.
        const linen = page.getByRole("option", { name: "Linen", exact: true });
        await linen.waitFor();
        assert.strictEqual(await linen.getAttribute("aria-selected"), "true");
        assert.strictEqual(await search.inputValue(), "");

        // A query that is an option's label, in any case, creates nothing.
        await search.pressSequentially("sale");
        await page.getByRole("option", { name: "Sale", exact: true }).waitFor();
        assert.deepStrictEqual(await options.allTextContents(), ["Sale"]);
      }),
    60_000,
  );

  it(
    "with search, Enter opens an empty selector, and leaves the list open while no row is highlighted",
    () =>
      withPage(async (page) => {
        const trigger = page.getByRole("combobox", {
          name: "Searched tags",
          exact: true,
        });
        const search = page.getByRole("combobox", { name: "Search options" });
        const expanded = async () => {
          await twoFrames(page);
          return trigger.getAttribute("aria-expanded");
        };

        await trigger.focus();
        await page.keyboard.down("Enter");
        await searchFocused(page);
        await page.keyboard.up("Enter");
        assert.strictEqual(await expanded(), "true");

        await search.pressSequentially("gi");
        await page.getByRole("option", { name: "Sale" }).waitFor({
          state: "hidden",
        });
        await page.keyboard.press("Enter");
        assert.strictEqual(await expanded(), "true");
        assert.strictEqual(await search.inputValue(), "gi");

        await page.keyboard.press("Escape");
        assert.strictEqual(await expanded(), "false");
      }),
    60_000,
  );

  it(
    "clearing with the list closed moves focus to the trigger",
    () =>
      withPage(async (page) => {
        for (const name of ["Tags", "Searched tags"]) {
          const trigger = page.getByRole("combobox", { name, exact: true });
          const clear = page.getByRole("button", {
            name: `Clear all ${name}`,
            exact: true,
          });
          for (const how of ["Enter", "Space", "mouse"]) {
            await trigger.click();
            await page
              .getByRole("option", { name: "Sale", exact: true })
              .click();
            await outputIs(page, "tags=sale");
            await page.keyboard.press("Escape");
            await page.getByRole("listbox").waitFor({ state: "hidden" });
            if (how === "mouse") {
              await clear.click();
            } else {
              await clear.focus();
              await page.keyboard.press(how);
            }
            await outputIs(page, "tags=");
            await twoFrames(page);
            assert.isTrue(await hasFocus(trigger), `${name}, ${how}`);
            assert.strictEqual(
              await trigger.getAttribute("aria-expanded"),
              "false",
            );
          }
        }
      }),
    60_000,
  );

  it(
    "Delete and Backspace on the closed trigger clear a selector with a clear button and no search",
    () =>
      withPage(async (page) => {
        const tags = page.getByRole("combobox", { name: "Tags", exact: true });
        const output = page.locator("output");
        const pickSale = async () => {
          await tags.click();
          await page.getByRole("option", { name: "Sale", exact: true }).click();
          await outputIs(page, "tags=sale");
        };
        const closeList = async () => {
          await page.keyboard.press("Escape");
          await page.getByRole("listbox").waitFor({ state: "hidden" });
        };
        for (const key of ["Delete", "Backspace"]) {
          await pickSale();
          await page.keyboard.press(key);
          await twoFrames(page);
          assert.strictEqual(await output.textContent(), "tags=sale");
          await closeList();

          for (const name of ["Searched tags", "New tags"]) {
            await page.getByRole("combobox", { name, exact: true }).focus();
            await page.keyboard.press(key);
            await twoFrames(page);
            assert.strictEqual(await output.textContent(), "tags=sale", name);
          }

          await tags.focus();
          await page.keyboard.press(key);
          await twoFrames(page);
          assert.strictEqual(await output.textContent(), "tags=", key);
          assert.isTrue(await hasFocus(tags));
        }
      }),
    60_000,
  );

  it(
    "with create, a query that is an option's value offers that option",
    () =>
      withPage(async (page) => {
        const trigger = page.getByRole("combobox", {
          name: "New tags",
          exact: true,
        });
        const options = page.getByRole("option");
        const promo = page.getByRole("option", {
          name: "Discounted",
          exact: true,
        });
        await trigger.click();
        await searchFocused(page);

        await page.keyboard.type("promo");
        await page
          .getByRole("option", { name: "Sale", exact: true })
          .waitFor({ state: "hidden" });
        assert.deepStrictEqual(await options.allTextContents(), ["Discounted"]);
        await page.keyboard.press("Enter");
        await outputIs(page, "tags=promo");
        await promo.click();
        await outputIs(page, "tags=");

        await page.keyboard.type("promo");
        await promo.click();
        await outputIs(page, "tags=promo");
        await page.keyboard.type("promo");
        await page
          .getByRole("option", { name: "Sale", exact: true })
          .waitFor({ state: "hidden" });
        assert.deepStrictEqual(await options.allTextContents(), ["Discounted"]);
        assert.strictEqual(await promo.getAttribute("aria-selected"), "true");

        await page.keyboard.press("ControlOrMeta+a");
        await page.keyboard.type("PROMO");
        await page
          .getByRole("option", { name: 'Create "PROMO"', exact: true })
          .click();
        await outputIs(page, "tags=promo,PROMO");
        await page.getByRole("option", { name: "PROMO", exact: true }).click();
        await outputIs(page, "tags=promo");
        assert.isTrue(await promo.isVisible());
      }),
    60_000,
  );

  it(
    "Enter in the search never submits the form around it",
    () =>
      withPage(async (page) => {
        await page.evaluate(() => {
          document.addEventListener("submit", (event) => {
            event.preventDefault();
            document.body.dataset.submits = String(
              Number(document.body.dataset.submits ?? 0) + 1,
            );
          });
        });
        const submits = () =>
          page.evaluate(() => Number(document.body.dataset.submits ?? 0));

        await page.getByRole("textbox", { name: "Before" }).press("Enter");
        assert.strictEqual(await submits(), 1);

        const pressEnter = async (name: string) => {
          const trigger = page.getByRole("combobox", { name, exact: true });
          await trigger.click();
          await searchFocused(page);
          for (const query of ["", "zzz"]) {
            await page.keyboard.type(query);
            for (const key of ["Enter", "Shift+Enter"]) {
              await page.keyboard.press(key);
              await twoFrames(page);
              assert.strictEqual(
                await submits(),
                1,
                `${name}, "${query}", ${key}`,
              );
              assert.strictEqual(
                await trigger.getAttribute("aria-expanded"),
                "true",
              );
            }
          }
          await page.keyboard.press("Escape");
        };
        await pressEnter("Searched tags");
        await page.getByRole("button", { name: "Open dialog" }).click();
        await pressEnter("Dialog tags");
      }),
    60_000,
  );

  it(
    "Shift+Tab in the search closes the list and returns to the trigger",
    () =>
      withPage(async (page) => {
        const shiftTab = async (name: string, how: "mouse" | "Enter") => {
          const trigger = page.getByRole("combobox", { name, exact: true });
          await (how === "mouse" ? trigger.click() : trigger.press("Enter"));
          await searchFocused(page);
          await page.keyboard.press("Shift+Tab");
          await twoFrames(page);
          const told = `${name}, ${how}, ${String(await page.locator("output").textContent())}`;
          assert.strictEqual(
            await trigger.getAttribute("aria-expanded"),
            "false",
            told,
          );
          assert.isTrue(await hasFocus(trigger), told);
        };
        const journey = async (name: string) => {
          await shiftTab(name, "mouse");
          await shiftTab(name, "Enter");
          await page.getByRole("combobox", { name, exact: true }).click();
          await page.getByRole("option", { name: "Sale", exact: true }).click();
          await outputIs(page, "tags=sale");
          await page.keyboard.press("Escape");
          await page
            .getByRole("button", { name: `Clear all ${name}`, exact: true })
            .waitFor();
          await shiftTab(name, "mouse");
          await shiftTab(name, "Enter");
          await page
            .getByRole("button", { name: `Clear all ${name}`, exact: true })
            .click();
          await outputIs(page, "tags=");
        };
        await journey("Searched tags");
        await page.getByRole("button", { name: "Open dialog" }).click();
        await journey("Dialog tags");
        assert.isTrue(await page.getByRole("dialog").first().isVisible());
      }),
    60_000,
  );
});
