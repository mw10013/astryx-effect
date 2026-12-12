import path from "node:path";

import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as HtmlServer from "effect/ui/html/HtmlServer";
import { chromium } from "playwright";
import { createServer } from "vite";

import {
  drawGlyph,
  type Glyph,
  parseSvg,
  svg,
  UnreadableSvgError,
} from "#astryx-effect/glyph.ts";

// Each library's file as it ships.
const TABLER_FILLED_CIRCLE_CHECK = `<svg
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="currentColor"
  class="icon icon-tabler icons-tabler-filled icon-tabler-circle-check"
>
  <path stroke="none" d="M0 0h24v24H0z" fill="none" />
  <path d="M17 3.34a10 10 0 1 1 -14.995 8.984l-.005 -.324l.005 -.324a10 10 0 0 1 14.995 -8.336zm-1.293 5.953a1 1 0 0 0 -1.32 -.083l-.094 .083l-3.293 3.292l-1.293 -1.292l-.094 -.083a1 1 0 0 0 -1.403 1.403l.083 .094l2 2l.094 .083a1 1 0 0 0 1.226 0l.094 -.083l4 -4l.083 -.094a1 1 0 0 0 -.083 -1.32z" />
</svg>`;
const HEROICONS_OUTLINE_X_MARK = `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" aria-hidden="true" data-slot="icon">
  <path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12"/>
</svg>`;
const MATERIAL_CLOSE = `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 -960 960 960"><path d="m249-207-42-42 231-231-231-231 42-42 231 231 231-231 42 42-231 231 231 231-42 42-231-231-231 231Z"/></svg>`;
// Ionicons' `dist/ionicons/svg/` copy, painted by its stylesheet.
const IONICONS_CSS_ADD_CIRCLE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" class="ionicon"><path d="M448 256c0-106-86-192-192-192S64 150 64 256s86 192 192 192 192-86 192-192Z" stroke-miterlimit="10" class="ionicon-fill-none ionicon-stroke-width"/><path d="M256 176v160M336 256H176" stroke-linecap="round" stroke-linejoin="round" class="ionicon-fill-none ionicon-stroke-width"/></svg>`;

/** The glyph's `<svg>` as the server renders it. */
const render = (glyph: Glyph) =>
  HtmlServer.renderToHtml(
    Html.component({
      name: "Host",
      model: Schema.Struct({}),
      message: Schema.Never,
    }).make({
      init: () => ({}),
      update: ($) => $.model,
      view: (h) =>
        h.div.children(drawGlyph(h, glyph, { "aria-hidden": "true" })),
    }),
    {},
  ).pipe(
    Effect.map(({ failures, html }) => {
      assert.deepStrictEqual(failures, []);
      return /<svg[\s\S]*<\/svg>/u.exec(html)?.[0] ?? html;
    }),
  );

describe("svg", () => {
  it("parses trusted and fallible inputs with the same glyph and tagged errors", () => {
    assert.deepStrictEqual(
      parseSvg(MATERIAL_CLOSE),
      Result.succeed(svg(MATERIAL_CLOSE)),
    );
    for (const source of [
      IONICONS_CSS_ADD_CIRCLE,
      "<svg><style/></svg>",
      "<svg></path>",
    ]) {
      const result = parseSvg(source);
      assert.isTrue(Result.isFailure(result));
      if (Result.isFailure(result))
        assert.instanceOf(result.failure, UnreadableSvgError);
    }
  });

  it.effect("keeps a fill set's paint, so Tabler filled draws solid", () =>
    Effect.gen(function* () {
      const out = yield* render(svg(TABLER_FILLED_CIRCLE_CHECK));
      assert.match(out, /^<svg [^>]*fill="currentColor"/u);
      assert.notMatch(out, /^<svg [^>]*stroke=/u);
      assert.include(out, '<path stroke="none" d="M0 0h24v24H0z" fill="none">');
    }),
  );

  it.effect("keeps a stroke set's width, so Heroicons outline stays 1.5", () =>
    Effect.gen(function* () {
      const out = yield* render(svg(HEROICONS_OUTLINE_X_MARK));
      assert.match(out, /^<svg [^>]*stroke-width="1.5"/u);
      assert.match(out, /^<svg [^>]*fill="none"/u);
      assert.match(out, /^<svg [^>]*stroke="currentColor"/u);
      assert.include(out, 'stroke-linecap="round"');
    }),
  );

  it.effect("paints an unpainted set, Material's, in the text color", () =>
    Effect.gen(function* () {
      const out = yield* render(svg(MATERIAL_CLOSE));
      assert.match(out, /^<svg [^>]*viewBox="0 -960 960 960"/u);
      assert.match(out, /^<svg [^>]*fill="currentColor"/u);
    }),
  );

  it.effect("leaves the size, class and aria to the caller", () =>
    Effect.gen(function* () {
      const out = yield* render(svg(MATERIAL_CLOSE));
      const root = /^<svg [^>]*>/u.exec(out)?.[0] ?? "";
      assert.notMatch(root, /width=|height=|class=|data-slot=/u);
      assert.strictEqual(root.match(/aria-hidden=/gu)?.length, 1);
    }),
  );

  it.effect("draws nested groups", () =>
    Effect.gen(function* () {
      const out = yield* render(
        svg(
          '<svg viewBox="0 0 24 24"><g fill="red"><g><circle cx="12" cy="12" r="4"/></g></g></svg>',
        ),
      );
      assert.include(
        out,
        '<g fill="red"><g><circle cx="12" cy="12" r="4"></circle></g></g>',
      );
    }),
  );

  it("refuses a file painted by its stylesheet, as Ionicons' CSS copies are", () => {
    assert.throws(() => svg(IONICONS_CSS_ADD_CIRCLE), UnreadableSvgError);
    assert.throws(
      () =>
        svg(
          '<svg viewBox="0 0 24 24"><style>path{fill:none}</style><path d="M0 0h1"/></svg>',
        ),
      UnreadableSvgError,
    );
  });

  it("refuses anything but one <svg>", () => {
    for (const source of [
      "",
      '<path d="M0 0h1"/>',
      '<svg viewBox="0 0 24 24"><path d="M0 0h1"/>',
      "<svg></svg><svg></svg>",
    ]) {
      const result = parseSvg(source);
      assert.isTrue(Result.isFailure(result));
      assert.throws(() => svg(source), UnreadableSvgError, undefined, source);
    }
  });
});

describe("drawGlyph", () => {
  // Effect UI's client sets each attribute with no namespace, so a browser
  // ignores an `xlink:href` it set and the `<use>` draws nothing.
  it("mounts an xlink:href glyph on the client and its <use> draws", async () => {
    const server = await createServer({
      configFile: false,
      root: path.join(import.meta.dirname, "glyph-client"),
      cacheDir: path.join(import.meta.dirname, "../node_modules/.vite/glyph"),
      server: { port: 0, host: "127.0.0.1" },
      logLevel: "silent",
    });
    const browser = await chromium.launch();
    try {
      await server.listen();
      const page = await browser.newPage();
      await page.goto(server.resolvedUrls?.local[0] ?? "");
      const use = page.locator("#mounted use");
      await use.waitFor({ state: "attached" });
      const drawn = await use.evaluate((element: SVGUseElement) => ({
        href: element.href.baseVal,
        width: element.getBBox().width,
      }));
      assert.deepStrictEqual(drawn, { href: "#dot", width: 4 });
    } finally {
      await browser.close();
      await server.close();
    }
  }, 60_000);
});
