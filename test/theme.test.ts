import { readFileSync } from "node:fs";

import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as HtmlServer from "effect/ui/html/HtmlServer";
import type { BrowserContextOptions, Page } from "playwright";

import { clientPages } from "./browser.ts";
import { App, blue, red } from "./theme-client/app.ts";
import { touchOf } from "./touch.ts";

const newPage = clientPages("theme");

const astryxCss = readFileSync(
  new URL(
    "../node_modules/@astryxdesign/core/dist/astryx.css",
    import.meta.url,
  ),
  "utf-8",
);

const open = async (options?: BrowserContextOptions) => {
  const page = await newPage(options);
  const problems: string[] = [];
  page.on("console", (message) => {
    if (["warning", "error"].includes(message.type()))
      problems.push(message.text());
  });
  page.on("pageerror", (error) => problems.push(error.message));
  await page.goto("/");
  await page.locator("body[data-ready]").waitFor();
  return { page, problems };
};

const textOf = async (page: Page, id: string) =>
  (await page.locator(`#${id}`).textContent()) ?? "";
const pathOf = (page: Page, id: string) =>
  page.locator(`#${id} path`).getAttribute("d");
const styleOf = (page: Page, selector: string, property: string) =>
  page
    .locator(selector)
    .first()
    .evaluate(
      (node, name) => getComputedStyle(node).getPropertyValue(name),
      property,
    );
const marks = (page: Page, name: string) =>
  page
    .locator(`[data-mark^="${name} "]`)
    .evaluateAll((nodes) => nodes.map((node) => node.dataset.mark));

describe("Theme on the server", () => {
  const render = HtmlServer.renderToHtml(App, {});

  it.effect("puts each theme's stylesheet in the head once", () =>
    Effect.gen(function* () {
      const { failures, head } = yield* render;
      assert.deepStrictEqual(failures, []);
      assert.lengthOf(head.match(/<style/gu) ?? [], 2);
      for (const { css } of [red, blue])
        assert.include(head, css?.().slice(-200) ?? "no css");
    }),
  );

  it.effect("paints before any script runs, over the app's layer", () =>
    Effect.gen(function* () {
      const document = HtmlServer.document(
        `<!doctype html><html><head></head><body><style>@layer reset, astryx-base, app, astryx-theme; @layer astryx-base { ${astryxCss} } @layer app { #hero { font-size: 11px; color: rgb(1, 1, 1) } }</style><div id="app"><!--app-html--></div><script type="module" src="/app.js"></script></body></html>`,
        yield* render,
      );
      yield* Effect.promise(async () => {
        const page = await newPage({ javaScriptEnabled: false });
        await page.setContent(document);
        assert.strictEqual(await styleOf(page, "#hero", "font-size"), "40px");
        assert.strictEqual(
          await styleOf(page, "#hero", "color"),
          "rgb(170, 0, 0)",
        );
      });
    }),
  );
});

describe("Theme in the browser", () => {
  it("hydrates every served node and leaves <html> alone", async () => {
    const { page, problems } = await open();
    await page.locator("#mode-dark").click();
    await page.locator('#first [data-mark="checkbox unchecked md"]').waitFor();
    assert.deepStrictEqual(
      await page.evaluate(() =>
        (
          globalThis as unknown as { readonly dropped: () => string[] }
        ).dropped(),
      ),
      [],
    );
    assert.deepStrictEqual(
      await page.locator("html").evaluate((html) => html.getAttributeNames()),
      [],
    );
    assert.deepStrictEqual(problems, []);
  });

  it("reads the nearest theme's values on the side in use", async () => {
    const { page } = await open({ colorScheme: "light" });
    assert.match(await textOf(page, "outside"), /^none default light /u);
    assert.strictEqual(
      await textOf(page, "in-first"),
      "test-red test-red light #aa0000",
    );
    assert.strictEqual(
      await textOf(page, "in-nested"),
      "test-blue test-blue light #0000aa",
    );
    assert.strictEqual(
      await textOf(page, "in-second"),
      "test-blue test-blue dark #8888ff",
    );
    await page.locator("#mode-dark").click();
    await page
      .locator("#in-first", { hasText: "test-red dark #ff8888" })
      .waitFor();
    await page.locator("#swap").click();
    await page
      .locator("#in-first", { hasText: "test-blue dark #8888ff" })
      .waitFor();
  });

  it("follows the reader's scheme under `system` inside a forced theme", async () => {
    const { page } = await open({ colorScheme: "light" });
    await page.locator("#mode-dark").click();
    await page.locator("#in-first", { hasText: "dark" }).waitFor();
    await page.locator("#in-nested", { hasText: "light" }).waitFor();
  });

  it("follows the reader's scheme under `system`", async () => {
    const { page } = await open({ colorScheme: "dark" });
    await page.addStyleTag({ content: ":root { color-scheme: light dark }" });
    await page.emulateMedia({ colorScheme: "light" });
    await page.locator("#in-first", { hasText: "light #aa0000" }).waitFor();
    await page.emulateMedia({ colorScheme: "dark" });
    await page.locator("#in-first", { hasText: "dark #ff8888" }).waitFor();
    await page.locator("#in-nested", { hasText: "dark #8888ff" }).waitFor();
    await page.locator("html").evaluate((html) => {
      html.dataset.theme = "light";
      html.style.colorScheme = "light";
    });
    await page.locator("#in-first", { hasText: "light #aa0000" }).waitFor();
  });

  it("draws a name with the nearest theme's glyph, else the app's", async () => {
    const { page } = await open();
    assert.strictEqual(await pathOf(page, "close-first"), "M1 1");
    assert.strictEqual(await pathOf(page, "check-lg"), "M8 8");
    assert.strictEqual(await pathOf(page, "check-filled"), "M9 9");
    assert.isFalse(await page.locator("#info-first").isVisible());
    const outside = await page.locator("#close-outside").innerHTML();
    assert.notInclude(outside, "M1 1");
    assert.strictEqual(
      await page.locator("#close-nested").innerHTML(),
      outside,
    );
  });

  it("styles the text types and colors a theme adds", async () => {
    const { page } = await open();
    const hero = page.locator("#hero");
    assert.strictEqual(await hero.getAttribute("data-type"), "testHero");
    assert.strictEqual(await hero.getAttribute("data-color"), "testBrand");
    assert.strictEqual(await styleOf(page, "#hero", "font-size"), "40px");
    assert.strictEqual(await styleOf(page, "#hero", "color"), "rgb(170, 0, 0)");
  });
});

describe("a theme's indicators", () => {
  it("are hidden from assistive technology by the port that draws them", async () => {
    const { page } = await open();
    await page.getByRole("combobox", { name: "Choice" }).click();
    await page.getByRole("option", { name: "A" }).waitFor();
    assert.deepStrictEqual(
      await page
        .locator('[data-mark]:not([data-mark^="star"])')
        .evaluateAll((nodes) =>
          nodes
            .filter((node) => node.closest('[aria-hidden="true"]') === null)
            .map((node) => node.dataset.mark),
        ),
      [],
    );
  });

  it("draw inside the kit's checkbox, which keeps its role, state and focus ring", async () => {
    const { page } = await open();
    const box = page.getByRole("checkbox", { name: "Agree" });
    await box.focus();
    await page.keyboard.press("Space");
    await page.locator('[data-mark="checkbox checked md"]').waitFor();
    assert.isTrue(await box.isChecked());
    assert.strictEqual(
      await box.locator("[data-mark]").getAttribute("data-mark"),
      "checkbox checked md",
    );
    assert.notStrictEqual(
      await box.evaluate((node) => getComputedStyle(node).outlineStyle),
      "none",
    );
    await box.click();
    await page.locator('[data-mark="checkbox unchecked md"]').waitFor();
  });

  it("draw inside the kit's radios, which keep the arrow keys", async () => {
    const { page } = await open();
    await page.getByRole("radio", { name: "A" }).focus();
    await page.keyboard.press("ArrowDown");
    await page.waitForFunction(
      () =>
        document.querySelectorAll('[data-mark="radio checked md"]').length ===
          1 &&
        document
          .querySelector('[data-mark="radio checked md"]')
          ?.closest('[role="radio"]')
          ?.getAttribute("aria-checked") === "true",
    );
    assert.isTrue(await page.getByRole("radio", { name: "B" }).isChecked());
  });

  it("draw a Selector's rows, a Spinner, a TreeList's toggle and an app's own name", async () => {
    const { page } = await open();
    assert.deepStrictEqual(await marks(page, "spinner"), ["spinner busy md"]);
    assert.deepStrictEqual(await marks(page, "star"), ["star checked md"]);
    assert.deepStrictEqual(await marks(page, "tree"), ["tree collapsed md"]);
    await page.locator('[data-mark^="tree"]').click();
    await page.locator('[data-mark="tree expanded md"]').waitFor();
    await page.getByRole("combobox", { name: "Choice" }).click();
    await page.getByRole("option", { name: "A" }).waitFor();
    assert.deepStrictEqual(await marks(page, "check"), [
      "check checked sm",
      "check unchecked sm",
    ]);
  });
});

describe("SyntaxTheme", () => {
  it("colors the code in it, and hands its values to the view", async () => {
    const { page } = await open();
    const [name, keyword, added, outside] = (
      await textOf(page, "syntax")
    ).split(/ (?![^(]*\))/u);
    assert.strictEqual(name, "dracula");
    assert.strictEqual(outside, "none");
    assert.match(keyword ?? "", /^#/u);
    assert.match(added ?? "", /^(?:#|rgba?)/u);
    for (const id of ["code-in", "code-own"])
      assert.strictEqual(
        await styleOf(page, `#${id}`, "--color-syntax-keyword"),
        keyword,
        id,
      );
    assert.strictEqual(
      await styleOf(page, "#code-own", "--color-syntax-background"),
      "transparent",
    );
  });
});

it("paints a touch on the choice band and leaves activation to the label", async () => {
  const { page } = await open({ hasTouch: true });
  await page.addStyleTag({
    content:
      ".astryx-checkbox-input, .astryx-radio-list { margin-block: 30px } body {padding-bottom: 120vh}",
  });
  const touch = await touchOf(page);
  for (const control of [
    page.getByRole("checkbox", { name: "Agree" }),
    page.getByRole("radio", { name: "B" }),
  ]) {
    const row = control.locator(
      "xpath=ancestor::*[label[@aria-hidden='true']][1]",
    );
    await row.scrollIntoViewIfNeeded({ timeout: 3000 });
    const rect = await row.boundingBox();
    assert.isNotNull(rect);
    const at = [rect.x + 6, rect.y + rect.height + 3] as const;
    await touch.down(at);
    await row
      .locator("xpath=self::*[@data-astryx-press='on']")
      .waitFor({ timeout: 2000 });
    assert.isFalse(await control.isChecked());
    assert.notStrictEqual(
      await control
        .locator("..")
        .evaluate((node) => getComputedStyle(node, "::after").backgroundColor),
      "rgba(0, 0, 0, 0)",
    );
    await touch.cancel();
    assert.isNull(await row.getAttribute("data-astryx-press"));
    await touch.tap(at);
    await control
      .locator("xpath=self::*[@aria-checked='true']")
      .waitFor({ timeout: 2000 });
  }
  const before = await page.evaluate(() => scrollY);
  const box = page.getByRole("checkbox", { name: "Agree" });
  const rect = await box.boundingBox();
  assert.isNotNull(rect);
  await touch.drag([rect.x + 5, rect.y + 5], [rect.x + 5, rect.y - 80]);
  assert.isAbove(await page.evaluate(() => scrollY), before);
  assert.isTrue(await box.isChecked());
  assert.strictEqual(await page.locator("[data-astryx-press]").count(), 0);
}, 60_000);

it("activates the nearer checkbox on either side of a gap between overlapping bands", async () => {
  const { page } = await open({ hasTouch: true });
  await page.addStyleTag({
    content: "#choices { display: grid; gap: 8px; margin: 30px }",
  });
  const touch = await touchOf(page);
  const boxes = page.locator("#choices").getByRole("checkbox");
  const rows = page.locator("#choices div:has(> label[aria-hidden=true])");
  const upper = await rows.first().boundingBox();
  const lower = await rows.last().boundingBox();
  assert.isNotNull(upper);
  assert.isNotNull(lower);
  for (const [index, y] of [
    [1, lower.y - 2],
    [0, upper.y + upper.height + 2],
  ] as const) {
    await touch.down([upper.x + upper.width / 2, y]);
    await rows
      .nth(index)
      .locator("xpath=self::*[@data-astryx-press='on']")
      .waitFor({ timeout: 2000 });
    await touch.up();
    await boxes
      .nth(index)
      .locator("xpath=self::*[@aria-checked='true']")
      .waitFor({ timeout: 2000 });
  }
}, 60_000);
