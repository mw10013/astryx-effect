import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as HtmlServer from "effect/ui/html/HtmlServer";

import { clientPages } from "./browser.ts";
import { App } from "./media-theme-client/app.ts";

const newPage = clientPages("media-theme");

const open = async () => {
  const page = await newPage({ colorScheme: "light" });
  await page.goto("/");
  await page.locator("body[data-ready]").waitFor();
  const side = async (expected: string) => {
    await page.waitForFunction(
      (value) =>
        (document.querySelector<HTMLElement>("#surface > div")?.dataset
          .astryxMedia ?? "none") === value,
      expected,
    );
  };
  return { page, side };
};

describe("MediaTheme", () => {
  it.effect("draws `fallback` on the server", () =>
    Effect.gen(function* () {
      const { html } = yield* HtmlServer.renderToHtml(App, {});
      assert.include(html, 'data-astryx-media="light"');
    }),
  );

  it("measures the surface, and again when its paint changes", async () => {
    const { page, side } = await open();
    await side("dark");
    assert.strictEqual(
      await page
        .locator("#surface > div")
        .evaluate((node) => getComputedStyle(node).colorScheme),
      "dark",
    );
    // Pale: the page's own dark text reads on it.
    await page.locator("#background-0").click();
    await side("none");
    // Translucent black, over the page's white.
    await page.locator("body").evaluate((body) => {
      body.style.background = "white";
    });
    await page.locator("#background-1").click();
    await side("dark");
  });

  it("takes `fallback` over an image", async () => {
    const { page, side } = await open();
    await side("dark");
    await page.locator("#background-2").click();
    await side("light");
  });

  it("keeps its content as the mode changes", async () => {
    const { page, side } = await open();
    await side("dark");
    const undo = await page.locator("#undo").elementHandle();
    for (const [mode, expected] of [
      ["off", "none"],
      ["light", "light"],
      ["dark", "dark"],
      ["auto", "dark"],
    ] as const) {
      await page.locator(`#mode-${mode}`).click();
      await side(expected);
    }
    assert.isTrue(await undo?.evaluate((node) => node.isConnected));
  });
});
