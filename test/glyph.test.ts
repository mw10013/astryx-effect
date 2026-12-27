import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Result from "effect/Result";

import {
  drawGlyph,
  type Glyph,
  parseSvg,
  svg,
  UnreadableSvgError,
} from "#astryx-effect/glyph.ts";

import { renderView } from "./view.ts";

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
  renderView((h) =>
    h.div.children(drawGlyph(h, glyph, { "aria-hidden": "true" })),
  ).pipe(Effect.map((html) => /<svg[\s\S]*<\/svg>/u.exec(html)?.[0] ?? html));

describe("svg", () => {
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

  it("refuses anything but one <svg>, and a paint that lives in CSS", () => {
    for (const source of [
      "",
      '<path d="M0 0h1"/>',
      '<svg viewBox="0 0 24 24"><path d="M0 0h1"/>',
      "<svg></path>",
      "<svg></svg><svg></svg>",
      "<svg><style/></svg>",
      IONICONS_CSS_ADD_CIRCLE,
    ]) {
      assert.isTrue(Result.isFailure(parseSvg(source)), source);
      assert.throws(() => svg(source), UnreadableSvgError, undefined, source);
    }
  });
});
