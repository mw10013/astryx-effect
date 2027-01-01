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
    await page.locator("#pale").click();
    await side("none");
    await page.locator("body").evaluate((body) => {
      body.style.background = "white";
    });
    await page.locator("#translucent-black").click();
    await side("dark");
  });

  it("measures again when a data attribute changes the surface", async () => {
    const { page, side } = await open();
    await side("dark");
    await page.addStyleTag({
      content: "#surface[data-on] { background: white !important; }",
    });
    await page.locator("#surface").evaluate((node) => {
      node.dataset.on = "";
    });
    await side("none");
  });

  it("takes `fallback` over an image", async () => {
    const { page, side } = await open();
    await side("dark");
    await page.locator("#image").click();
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

it("reads the caption region and drops the previous mode when the photo fails", async () => {
  const { page } = await open();
  const caption = page.getByText("Trail", { exact: true });
  const expectMode = async (mode: string) => {
    await caption
      .and(page.locator(`[data-astryx-media="${mode}"] span`))
      .waitFor();
  };
  await expectMode("light");
  await page.getByRole("button", { name: "ground" }).click();
  await expectMode("dark");
  await page.getByRole("button", { name: "sunset" }).click();
  await expectMode("light");
  await page.getByRole("button", { name: "missing" }).click();
  await page
    .locator("section [data-astryx-media]")
    .waitFor({ state: "detached" });
  assert.isTrue(await caption.isVisible());
}, 60_000);
