import { assert, describe, it } from "@effect/vitest";
import type { Page } from "playwright";

import { clientPages, overlapTests } from "./browser.ts";

overlapTests();
const newPage = clientPages("async-search");

const open = async () => {
  const page = await newPage();
  await page.goto("/");
  page.setDefaultTimeout(5000);
  await page.locator("output").first().waitFor();
  return page;
};

const said = (page: Page, text: string) =>
  page.getByRole("status").filter({ hasText: text }).first();
const output = (page: Page, name: string) =>
  page
    .locator("output")
    .filter({ hasText: `${name}: ` })
    .textContent();
const outputHas = (page: Page, name: string, text: string) =>
  page
    .locator("output")
    .filter({ hasText: `${name}: ` })
    .filter({ hasText: text })
    .waitFor({ timeout: 3000 });
const highlighted = (page: Page) =>
  page.locator('[role="option"][data-highlighted]').allTextContents();

describe("a search the app answers", () => {
  it("asks once the typing rests, says it is late, and ignores an older answer", async () => {
    const page = await open();
    const field = page.getByRole("combobox", { name: "City", exact: true });
    await field.click();
    await outputHas(page, "one", "asked=[]");
    await page.waitForTimeout(300);
    assert.strictEqual(await field.getAttribute("aria-expanded"), "false");
    assert.isFalse(
      await page.locator(".astryx-typeahead-popup").first().isVisible(),
    );

    await page.keyboard.type("a");
    await outputHas(page, "one", "asked=[][a]");
    await said(page, "Searching…").waitFor();
    assert.strictEqual(await field.getAttribute("aria-busy"), "true");

    await page.keyboard.type("b");
    await page.getByRole("option", { name: "Abuja" }).waitFor();
    await said(page, "2 results").waitFor();
    assert.isNull(await field.getAttribute("aria-busy"));
    // The answer to "a", which has a third city, comes after this.
    await page.waitForTimeout(1000);
    assert.strictEqual(await page.getByRole("option").count(), 2);
    assert.include(await output(page, "one"), "asked=[][a][ab] ");
  }, 60_000);

  it("asks once for a run of keys", async () => {
    const page = await open();
    await page.getByRole("combobox", { name: "City", exact: true }).focus();
    await page.keyboard.type("lagos", { delay: 30 });
    await page.getByRole("option", { name: "Lagos" }).waitFor();
    assert.include(await output(page, "one"), "asked=[lagos] ");
  }, 60_000);

  it("keeps the last rows, which can't be picked, and the highlight the user set", async () => {
    const page = await open();
    const field = page.getByRole("combobox", { name: "City", exact: true });
    await field.focus();
    await page.keyboard.type("la");
    const lahore = page.getByRole("option", { name: "Lahore" });
    await lahore.waitFor();
    assert.deepStrictEqual(await highlighted(page), ["LagosNigeria"]);
    await page.keyboard.press("Backspace");
    await outputHas(page, "one", "[l]");
    await page.keyboard.press("ArrowDown");
    assert.deepStrictEqual(await highlighted(page), ["LahorePakistan"]);
    assert.strictEqual(await lahore.getAttribute("aria-disabled"), "true");
    await page.keyboard.press("Enter");
    assert.include(await output(page, "one"), "value= ");

    await page
      .locator('[role="option"]:not([aria-disabled])')
      .first()
      .waitFor();
    assert.deepStrictEqual(await highlighted(page), ["LahorePakistan"]);
    await page.keyboard.press("Enter");
    await outputHas(page, "one", "value=lahore opens=true,false");
    assert.strictEqual(await field.inputValue(), "Lahore");
  }, 60_000);

  it("says what it didn't find and why it failed, and asks again on the next opening", async () => {
    const page = await open();
    const field = page.getByRole("combobox", { name: "City", exact: true });
    await field.focus();
    await page.keyboard.type("zz");
    await said(page, "No such city").waitFor();
    await field.fill("fail");
    await said(page, "The city list is down").waitFor();
    await page.keyboard.press("Escape");
    await page
      .locator(".astryx-typeahead-popup")
      .first()
      .waitFor({ state: "hidden" });
    await field.click();
    await outputHas(page, "one", "asked=[zz][fail][]");
  }, 60_000);

  it("in a tokenizer, keeps the picked token's label and asks nothing for the text a pick clears", async () => {
    const page = await open();
    const field = page.getByRole("combobox", { name: "Cities", exact: true });
    await field.focus();
    await page.keyboard.type("lah");
    await page.getByRole("option", { name: "Lahore" }).click();
    await outputHas(page, "many", "value=lahore");
    await page.locator(".astryx-token", { hasText: "Lahore" }).waitFor();
    await page.waitForTimeout(400);
    assert.include(await output(page, "many"), "asked=[lah] ");
    await field.click();
    await outputHas(page, "many", "asked=[lah][]");
    await page.locator(".astryx-token", { hasText: "Lahore" }).waitFor();
  }, 60_000);

  it("in a palette, invites typing, keeps the rows that still fit pickable, and marks the picked one", async () => {
    const page = await open();
    const trigger = page.getByRole("button", { name: "Go to", exact: true });
    await trigger.click();
    await said(page, "Type to search").waitFor();
    await outputHas(page, "palette", "asked=[]");
    await page.keyboard.type("la");
    await page.getByRole("option", { name: "Lahore" }).waitFor();
    await said(page, "2 results").waitFor();
    await page.keyboard.type("g");
    assert.deepStrictEqual(await page.getByRole("option").allTextContents(), [
      "Lagos",
    ]);
    await page.keyboard.press("Enter");
    await outputHas(page, "palette", "value=lagos");
    await page.getByRole("dialog").waitFor({ state: "detached" });

    await trigger.click();
    await outputHas(page, "palette", "[] value=lagos");
    await page.keyboard.type("la");
    const lagos = page.getByRole("option", { name: "Lagos" });
    await lagos.waitFor();
    assert.strictEqual(await lagos.getAttribute("aria-selected"), "true");
    await page.keyboard.press("Escape");
    await page.getByRole("dialog").waitFor({ state: "detached" });
    assert.include(await output(page, "palette"), "value=lagos ");
  }, 60_000);

  for (const [name, section] of [
    ["City", "one"],
    ["Cities", "many"],
  ] as const) {
    for (const leaving of ["Escape", "a blur"] as const) {
      it(`shows no spinner in ${name} once ${leaving} closes it with a question unanswered`, async () => {
        const page = await open();
        const field = page.getByRole("combobox", { name, exact: true });
        const spinner = page.locator(".astryx-spinner");
        await field.focus();
        await page.keyboard.type("a");
        await outputHas(page, section, "[a]");
        await (leaving === "Escape"
          ? page.keyboard.press("Escape")
          : field.blur());
        await outputHas(page, section, "opens=true,false");
        await page.waitForTimeout(400);
        assert.isNull(await field.getAttribute("aria-busy"));
        assert.strictEqual(await spinner.count(), 0);
      }, 60_000);
    }

    it(`keeps the text of ${name} and submits nothing on Enter while a question waits`, async () => {
      const page = await open();
      const field = page.getByRole("combobox", { name, exact: true });
      await field.focus();
      await page.keyboard.type("a");
      await page.keyboard.press("Enter");
      await outputHas(page, section, "[a]");
      await page.keyboard.press("Enter");
      await page.waitForTimeout(100);
      assert.strictEqual(await field.inputValue(), "a");
      await page.getByRole("option", { name: "Aarhus" }).waitFor();
      assert.include(await output(page, section), "submits=0 ");
      await page.keyboard.press("Enter");
      await outputHas(page, section, "value=aarhus");

      await field.fill("zz");
      await said(page, "No ").waitFor();
      await page.keyboard.press("Enter");
      await outputHas(page, section, "submits=1 ");
    }, 60_000);
  }

  for (const [name, section] of [
    ["City", "one"],
    ["Cities", "many"],
  ] as const) {
    it(`picks in ${name} on Enter once an answer drops the highlighted row`, async () => {
      const page = await open();
      const field = page.getByRole("combobox", { name, exact: true });
      await field.focus();
      await page.keyboard.type("la");
      const lahore = page.getByRole("option", { name: "Lahore" });
      await lahore.waitFor();
      await page.keyboard.type("g");
      await outputHas(page, section, "[lag]");
      await page.keyboard.press("ArrowDown");
      assert.deepStrictEqual(await highlighted(page), ["LahorePakistan"]);
      await lahore.waitFor({ state: "detached" });
      await page.keyboard.press("Enter");
      await outputHas(page, section, "value=lagos");
      assert.include(await output(page, section), "submits=0 ");
    }, 60_000);
  }

  it("keeps the last empty or failed text until the next state", async () => {
    const page = await open();
    const field = page.getByRole("combobox", { name: "City", exact: true });
    const popup = page.locator(".astryx-typeahead-popup").first();
    await field.focus();
    for (const [first, text] of [
      ["zz", "No such city"],
      ["fail", "The city list is down"],
    ] as const) {
      await field.fill(first);
      await said(page, text).waitFor();
      await field.fill("zzz");
      const seen = await popup.evaluate(async (node) => {
        const states = new Set<string>();
        const end = performance.now() + 600;
        while (performance.now() < end) {
          states.add(
            getComputedStyle(node).visibility === "visible"
              ? (node.querySelector(".astryx-typeahead-empty-state")
                  ?.textContent ?? "")
              : "hidden",
          );
          await new Promise(requestAnimationFrame);
        }
        return [...states];
      });
      assert.deepStrictEqual(seen, [text, "Searching…"]);
      await said(page, "No such city").waitFor();
    }
  }, 60_000);

  it("in a palette that stays mounted, asks as it opens, each time, with empty text", async () => {
    const page = await open();
    const trigger = page.getByRole("button", { name: "Go to and stay" });
    const search = page.getByRole("combobox", { name: "Search commands" });
    await page.waitForTimeout(300);
    assert.include(await output(page, "mounted"), "asked= ");
    await trigger.click();
    await outputHas(page, "mounted", "asked=[] ");
    await page.keyboard.type("lah");
    await outputHas(page, "mounted", "asked=[][lah] ");
    await page.keyboard.press("Escape");
    await search.waitFor({ state: "hidden" });
    await trigger.click();
    await outputHas(page, "mounted", "asked=[][lah][] ");
    assert.strictEqual(await search.inputValue(), "");
  }, 60_000);

  for (const [name, trigger] of [
    ["mounted", "Go to and stay"],
    ["plain", "Pick and stay"],
  ] as const) {
    it(`keeps the text and rows of the ${name} palette after a pick, and asks nothing`, async () => {
      const page = await open();
      const search = page.getByRole("combobox", { name: "Search commands" });
      const rows = () => page.getByRole("option").allTextContents();
      await page.getByRole("button", { name: trigger, exact: true }).click();
      await search.waitFor();
      await page.keyboard.type("la");
      await page.getByRole("option", { name: "Aarhus" }).waitFor({
        state: "detached",
      });
      await page.getByRole("option", { name: "Lahore" }).waitFor();
      const asked = name === "plain" ? "asked= " : "asked=[][la] ";
      await page.getByRole("option", { name: "Lahore" }).click();
      await outputHas(page, name, `${asked}value=lahore`);
      assert.strictEqual(await search.inputValue(), "la");
      assert.deepStrictEqual(await rows(), ["Lagos", "Lahore"]);

      await page.keyboard.type("g");
      await page.keyboard.press("Enter");
      await outputHas(page, name, "value=lagos");
      await page.waitForTimeout(400);
      assert.strictEqual(await search.inputValue(), "lag");
      assert.deepStrictEqual(await rows(), ["Lagos"]);
      assert.include(await output(page, name), asked);
    }, 60_000);
  }
});
