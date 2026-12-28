import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as HtmlServer from "effect/ui/html/HtmlServer";
import type { Page } from "playwright";

import { clientPages } from "./browser.ts";
import { App } from "./scope-client/app.ts";

const newPage = clientPages("scope");

interface ScopeTest {
  readonly runs: Readonly<Record<string, number>>;
  readonly kept: () => number;
  readonly served: number;
}

const read = (page: Page) =>
  page.evaluate(() => {
    const { runs, kept, served } = (
      globalThis as unknown as { readonly scopeTest: ScopeTest }
    ).scopeTest;
    return { runs: { ...runs }, kept: kept(), served };
  });

const open = async () => {
  const page = await newPage();
  const problems: string[] = [];
  page.on("console", (message) => {
    if (["warning", "error"].includes(message.type()))
      problems.push(message.text());
  });
  page.on("pageerror", (error) => problems.push(error.message));
  await page.goto("/");
  await page.locator('[data-press="a"]').click();
  await page.locator("output", { hasText: "1" }).waitFor();
  return { page, problems };
};

const attr = (page: Page, region: string, name: string) =>
  page
    .locator(`[data-region="${region}"] [${name}]`)
    .evaluateAll(
      (nodes, attribute) => nodes.map((node) => node.getAttribute(attribute)),
      name,
    );

describe("the scope a provider sets", () => {
  it.effect("reaches views, lazy views and components on the server", () =>
    Effect.gen(function* () {
      const { failures, html } = yield* HtmlServer.renderToHtml(App, {});
      assert.deepStrictEqual(failures, []);
      for (const name of ["none", "one", "two"])
        assert.include(html, `data-lazy="${name}"`);
      assert.include(html, 'data-nested="one"');
      assert.include(html, 'data-inner="two"');
      assert.notInclude(html, 'data-same="false"');
    }),
  );

  it("hydrates without a mismatch and keeps every served node", async () => {
    const { page, problems } = await open();
    const { kept, served } = await read(page);
    assert.strictEqual(kept, served);
    assert.deepStrictEqual(problems, []);
  });

  it("draws one lazy view apart in two regions, and again only where the scope changed", async () => {
    const { page } = await open();
    assert.deepStrictEqual((await read(page)).runs, {
      none: 1,
      one: 1,
      two: 1,
    });
    await page.locator("#swap").click();
    await page.locator('[data-region="a"] [data-lazy="two"]').waitFor();
    const { runs } = await read(page);
    assert.strictEqual(runs.none, 1);
    assert.strictEqual(runs.one, 1);
  });

  it("reaches a provider inside a component that does not read it", async () => {
    const { page } = await open();
    const beyond = page.locator("[data-beyond]");
    assert.strictEqual(await beyond.getAttribute("data-beyond"), "one");
    assert.strictEqual(await beyond.textContent(), "one");
  });

  it("reaches kit children and components with their own view, and follows a change", async () => {
    const { page, problems } = await open();
    await page.getByRole("button", { name: "Kit one" }).click();
    assert.deepStrictEqual(await attr(page, "a", "data-panel"), ["one"]);
    assert.deepStrictEqual(await attr(page, "a", "data-nested"), [
      "one",
      "one",
    ]);
    await page.locator("#swap").click();
    await page.getByRole("button", { name: "Kit two" }).nth(1).waitFor();
    assert.deepStrictEqual(await attr(page, "a", "data-panel"), ["two"]);
    assert.deepStrictEqual(await attr(page, "a", "data-nested"), [
      "two",
      "two",
    ]);
    assert.deepStrictEqual(problems, []);
  });
});
