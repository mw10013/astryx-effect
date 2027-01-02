import { assert, describe, it } from "@effect/vitest";

import { clientPages, overlapTests } from "./browser.ts";

overlapTests();
const newPage = clientPages("touch-presentation");

describe("Touch presentation", () => {
  it("keeps the focused sheet open through a resize, then anchors on the next open", async () => {
    const page = await newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
    });
    page.setDefaultTimeout(6000);
    await page.goto("/");
    const trigger = page.getByRole("button", { name: "Shipping" });
    const sheet = page.locator(".astryx-bottom-sheet");
    await trigger.tap();
    const done = sheet.getByRole("button", { name: "Done" });
    await done.focus();

    await page.setViewportSize({ width: 900, height: 844 });
    await page.waitForFunction(
      () => !matchMedia("(width < 768px), (height < 500px)").matches,
    );
    await page.evaluate(
      () =>
        new Promise((resolve) => {
          requestAnimationFrame(() => requestAnimationFrame(resolve));
        }),
    );
    assert.isTrue(
      await done.evaluate((node) => node === document.activeElement),
    );

    await done.tap();
    await sheet.waitFor({ state: "hidden" });
    await trigger.tap();
    await page
      .locator(".astryx-popover")
      .getByRole("button", { name: "Done" })
      .waitFor();
  }, 30_000);

  it("shows sheets, drills back and submits one native value at 390px with touch", async () => {
    const page = await newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
    });
    page.setDefaultTimeout(6000);
    await page.goto("/");
    const native = page
      .getByLabel("Native fruit", { exact: true })
      .and(page.locator("select"));
    await native.waitFor();
    await native.selectOption("pear");
    assert.deepEqual(
      await page
        .locator("form")
        .evaluate((form: HTMLFormElement) =>
          new FormData(form).getAll("Native fruit"),
        ),
      ["pear"],
    );

    await page.getByRole("button", { name: "Shipping" }).tap();
    const shipping = page
      .locator(".astryx-bottom-sheet")
      .and(page.getByRole("dialog", { name: "Shipping" }));
    await shipping.getByRole("button", { name: "Done" }).tap();
    await shipping.waitFor({ state: "hidden" });

    await page.getByRole("button", { name: "Actions" }).tap();
    const actions = page.getByRole("dialog", { name: "Actions" });
    const filter = actions.getByRole("searchbox", { name: "Filter actions" });
    await filter.fill("draft");
    assert.equal(
      await actions.getByRole("button", { name: "Print" }).count(),
      0,
    );
    const draft = actions.getByRole("checkbox", { name: "Include draft" });
    await draft.check();
    assert.isTrue(await draft.isChecked());
    await filter.fill("");
    assert.isTrue(
      await actions.getByRole("radio", { name: "PDF" }).isChecked(),
    );
    assert.equal(
      await actions.getByRole("link", { name: "Help" }).getAttribute("href"),
      "#help",
    );
    const exportRow = actions.getByRole("button", { name: "Export" });
    await exportRow.tap();
    await actions.getByRole("button", { name: "CSV" }).waitFor();
    assert.equal(
      await actions.getByRole("button", { name: "Print" }).count(),
      0,
    );
    await page.keyboard.press("Escape");
    await exportRow.waitFor();
    assert.isTrue(
      await exportRow.evaluate((node) => node === document.activeElement),
    );
    await exportRow.tap();
    await actions.getByRole("button", { name: "Back" }).tap();
    await exportRow.waitFor();
    await page.keyboard.press("Escape");
    await actions.waitFor({ state: "hidden" });

    await page.getByRole("button", { name: "Fruit", exact: true }).tap();
    const fruit = page.getByRole("dialog", { name: "Fruit", exact: true });
    await fruit.getByRole("button", { name: "Apple" }).tap();
    await fruit.waitFor({ state: "hidden" });
    await page.getByRole("button", { name: "Search fruit", exact: true }).tap();
    const search = page.getByRole("dialog", { name: "Search fruit" });
    await search.getByRole("combobox").fill("Pea");
    assert.equal(
      await search.getByRole("option", { name: "Apple" }).count(),
      0,
    );
    await search.getByRole("option", { name: "Pear" }).tap();
    await search.waitFor({ state: "hidden" });
    assert.equal(await native.inputValue(), "pear");
    await page.getByRole("button", { name: "Clear Fruit" }).tap();
    await page.waitForFunction(() => {
      const form = document.querySelector("form");
      return form !== null && new FormData(form).get("Fruit") === "";
    });
  }, 60_000);

  it.each([
    { width: 390, hasTouch: true, filtered: false },
    { width: 1280, hasTouch: false, filtered: false },
    { width: 1280, hasTouch: false, filtered: true },
  ])(
    "Escape dismisses a submenu sheet before its anchored parent at $width px (filtered: $filtered)",
    async ({ width, hasTouch, filtered }) => {
      const page = await newPage({
        viewport: { width, height: 844 },
        hasTouch,
      });
      page.setDefaultTimeout(6000);
      await page.goto(
        filtered ? "/?submenu-sheet-filtered" : "/?submenu-sheet",
      );
      const press = hasTouch ? "tap" : "click";
      await page.getByRole("button", { name: "Actions" })[press]();
      const exportRow = page.getByRole("menuitem", { name: "Export" });
      await exportRow[press]();
      const submenu = page.getByRole("dialog", { name: "Export" });
      await submenu.getByRole("button", { name: "CSV" }).waitFor();
      await page.waitForFunction(
        () =>
          document.activeElement !== null &&
          document.activeElement.closest(".astryx-bottom-sheet") !== null,
      );
      await page.keyboard.press("Escape");
      await submenu.waitFor({ state: "hidden" });
      await exportRow.waitFor();
      const focus = filtered
        ? page.getByRole("searchbox", { name: "Filter actions" })
        : exportRow;
      assert.isTrue(
        await focus.evaluate((element) => element === document.activeElement),
      );
      await page.keyboard.press("Escape");
      await exportRow.waitFor({ state: "hidden" });
    },
    30_000,
  );

  it("Escape closes both menus when closeParentOnEsc is set", async () => {
    const page = await newPage();
    await page.goto("/?submenu-sheet-close-parent");
    await page.getByRole("button", { name: "Actions" }).click();
    const exportRow = page.getByRole("menuitem", { name: "Export" });
    await exportRow.click();
    const submenu = page.getByRole("dialog", { name: "Export" });
    await submenu.getByRole("button", { name: "CSV" }).waitFor();
    await page.keyboard.press("Escape");
    await submenu.waitFor({ state: "hidden" });
    await exportRow.waitFor({ state: "hidden" });
  }, 30_000);

  it("honors an external form and dismisses the default-open list once", async () => {
    const page = await newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
    });
    page.setDefaultTimeout(6000);
    await page.goto("/?default-open");
    await page.getByRole("option", { name: "Apple" }).waitFor();
    await page.keyboard.press("Escape");
    await page
      .getByRole("option", { name: "Apple" })
      .waitFor({ state: "hidden" });
    await page.getByRole("button", { name: "Initially open" }).waitFor();
    assert.equal(
      await page.getByRole("dialog", { name: "Initially open" }).count(),
      0,
    );
    assert.isFalse(
      await page
        .locator("form")
        .evaluate((form: HTMLFormElement) => form.checkValidity()),
    );
  }, 30_000);

  it("keeps picked choices and tokens with their fields after using phone sheets", async () => {
    const page = await newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
    });
    page.setDefaultTimeout(6000);
    await page.goto("/");
    const chooser = page.getByRole("button", { name: "Choices", exact: true });
    await chooser.tap();
    const choices = page.getByRole("dialog", { name: "Choices", exact: true });
    await choices.getByRole("checkbox", { name: "Pear" }).check();
    await page.keyboard.press("Escape");
    await choices.waitFor({ state: "hidden" });

    const tokenizer = page.getByRole("button", { name: "Tokens", exact: true });
    await tokenizer.tap();
    const tokens = page.getByRole("dialog", { name: "Tokens", exact: true });
    await tokens.getByRole("combobox").fill("Pea");
    await tokens.getByRole("option", { name: "Pear" }).tap();
    await page.keyboard.press("Escape");
    await tokens.waitFor({ state: "hidden" });
    assert.deepEqual(
      await page.locator("form").evaluate((form: HTMLFormElement) => ({
        choices: new FormData(form).getAll("choices"),
        tokens: new FormData(form).getAll("tokens"),
      })),
      { choices: ["apple", "pear"], tokens: ["apple", "pear"] },
    );
    await page.getByRole("button", { name: /Remove Pear/u }).waitFor();
  }, 30_000);

  it("filters a searchable multi-selector inside its sheet", async () => {
    const page = await newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
    });
    page.setDefaultTimeout(6000);
    await page.goto("/?search-choices");
    await page.getByRole("button", { name: "Choices", exact: true }).tap();
    const dialog = page.getByRole("dialog", { name: "Choices", exact: true });
    await dialog.getByRole("combobox").fill("Pea");
    await dialog
      .getByRole("option", { name: "Apple", exact: true })
      .waitFor({ state: "hidden" });
    await dialog.getByRole("option", { name: "Pear", exact: true }).tap();
  }, 30_000);

  it("keeps the anchored surfaces at 390px with a mouse", async () => {
    const page = await newPage({ viewport: { width: 390, height: 844 } });
    await page.goto("/");
    await page.getByRole("button", { name: "Shipping" }).click();
    await page
      .locator(".astryx-popover")
      .getByRole("button", { name: "Done" })
      .click();
    await page.getByRole("button", { name: "Actions" }).click();
    await page.getByRole("menuitem", { name: "Print" }).waitFor();
    await page.keyboard.press("Escape");
    await page.getByRole("combobox", { name: "Fruit", exact: true }).click();
    await page.getByRole("option", { name: "Pear" }).click();
    await page
      .getByRole("combobox", { name: "Search fruit", exact: true })
      .click();
    const search = page.getByRole("combobox", { name: "Search options" });
    await search.fill("App");
    await page.getByRole("option", { name: "Apple" }).click();
    await page
      .getByRole("combobox", { name: "Native fruit", exact: true })
      .waitFor();
    assert.equal(await page.locator("select").count(), 0);
    assert.equal(await page.locator(".astryx-bottom-sheet").count(), 0);
  }, 60_000);
});
