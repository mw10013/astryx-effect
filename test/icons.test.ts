import { isDeepStrictEqual } from "node:util";

import {
  Icon as AstryxIcon,
  registerIcons as registerAstryxIcons,
  resetIcons as resetAstryxIcons,
} from "@astryxdesign/core/Icon";
import { neutralIconRegistry } from "@astryxdesign/theme-neutral";
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as HtmlServer from "effect/ui/html/HtmlServer";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach } from "vite-plus/test";

import { fallbackIcons } from "#astryx-effect/fallbackIcons.ts";
import { svg } from "#astryx-effect/glyph.ts";
import { Icon } from "#astryx-effect/Icon.ts";
import {
  glyphOf,
  type IconName,
  type NamespacedIconName,
  registerIcons,
  resetIcons,
} from "#astryx-effect/icons.ts";
import { neutralIcons } from "#astryx-effect/neutralIcons.ts";
import { iconTables } from "#scripts/lib/icon-tables.ts";

const NAMES = Object.keys(fallbackIcons) as readonly (
  | IconName
  | NamespacedIconName
)[];

/** The glyph Astryx's `<Icon icon={name} />` draws, read back with `svg`. */
const astryxGlyph = (name: IconName | NamespacedIconName) => {
  const markup = renderToStaticMarkup(
    createElement(AstryxIcon, { icon: name as IconName }),
  );
  const source = /<svg[\s\S]*<\/svg>/u.exec(markup)?.[0];
  return source === undefined ? undefined : svg(source);
};

/** The names whose glyph differs between Astryx and `glyphOf`. */
const differing = () =>
  NAMES.filter((name) => !isDeepStrictEqual(glyphOf(name), astryxGlyph(name)));

afterEach(() => {
  resetIcons();
  resetAstryxIcons();
});

describe("icon tables", () => {
  it("are what `vp run icons` generates from Astryx today", () => {
    assert.deepStrictEqual(
      { fallbackIcons, neutralIcons },
      Object.fromEntries(
        iconTables().map(({ glyphs, name }) => [name, glyphs]),
      ),
    );
  });

  it("cover every Astryx name and the namespaced one a port draws", () => {
    assert.include(NAMES, "numberInput:stepperDown");
    assert.lengthOf(Object.keys(neutralIcons), 30);
    assert.lengthOf(NAMES, 31);
  });
});

describe("glyphOf", () => {
  it("draws Astryx's fallback for every name when no table is registered", () => {
    assert.deepStrictEqual(differing(), []);
  });

  it("draws the neutral theme's glyphs once both sides register it", () => {
    registerAstryxIcons(neutralIconRegistry);
    registerIcons(neutralIcons);
    assert.deepStrictEqual(differing(), []);
  });

  it("differs from Astryx when only one side registers the theme", () => {
    registerAstryxIcons(neutralIconRegistry);
    const astryxOnly = differing();
    resetAstryxIcons();
    registerIcons(neutralIcons);
    assert.isNotEmpty(astryxOnly);
    assert.deepStrictEqual(differing(), astryxOnly);
  });

  it("merges a later table over an earlier one", () => {
    const marker = svg('<svg viewBox="0 0 1 1"><path d="M0 0h1v1H0z"/></svg>');
    registerIcons(neutralIcons);
    registerIcons({ close: marker });
    assert.strictEqual(glyphOf("close"), marker);
    assert.strictEqual(glyphOf("check"), neutralIcons.check);
  });

  it("has no glyph for a name no table holds", () => {
    assert.isUndefined(glyphOf("myLib:unknown"));
  });
});

/** The markup `Icon(h, { icon: name })` draws on the server, inside a `<div>`. */
const effectMarkup = (name: IconName | NamespacedIconName, label?: string) =>
  Effect.map(
    HtmlServer.renderToHtml(
      Html.component({
        name: "Host",
        model: Schema.Struct({}),
        message: Schema.Never,
      }).make({
        init: () => ({}),
        update: ($) => $.model,
        view: (h) => h.div.children(Icon(h, { icon: name, label })),
      }),
      {},
    ),

    ({ html }) =>
      /<div[^>]*>(?<inner>[\s\S]*)<\/div>/u.exec(html)?.groups?.inner ?? html,
  );

/** The a11y and size attributes on a name's `<span>` and its `<svg>`. */
const frame = (markup: string) => {
  const open = (tag: string) =>
    new RegExp(`<${tag}\\b[^>]*>`, "u").exec(markup)?.[0] ?? "";
  const attrs = (tag: string, names: readonly string[]) =>
    Object.fromEntries(
      names.map((name) => [
        name,
        new RegExp(`\\s${name}="(?<value>[^"]*)"`, "u").exec(open(tag))?.groups
          ?.value,
      ]),
    );
  return {
    span: attrs("span", [
      "aria-hidden",
      "role",
      "aria-label",
      "data-size",
      "data-color",
    ]),
    svg: attrs("svg", ["aria-hidden", "width", "height"]),
  };
};

describe("Icon by name", () => {
  it.effect(
    "draws Astryx's span and svg for every name, hidden unless labelled",
    () =>
      Effect.gen(function* () {
        for (const name of NAMES) {
          for (const label of [undefined, "Done"]) {
            const astryx = renderToStaticMarkup(
              createElement(AstryxIcon, {
                icon: name as IconName,
                ...(label === undefined ? {} : { label }),
              }),
            );
            assert.deepStrictEqual(
              frame(yield* effectMarkup(name, label)),
              frame(astryx),
              `${name} ${label ?? "unlabelled"}`,
            );
          }
        }
      }),
  );

  it.effect("hides the svg inside a name's span", () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(frame(yield* effectMarkup("close")).svg, {
        "aria-hidden": "true",
        width: "1em",
        height: "1em",
      });
    }),
  );

  it.effect("draws nothing for a name no table holds, as Astryx does", () =>
    Effect.gen(function* () {
      assert.strictEqual(
        renderToStaticMarkup(
          createElement(AstryxIcon, { icon: "myLib:unknown" as IconName }),
        ),
        "",
      );
      assert.strictEqual(yield* effectMarkup("myLib:unknown"), "");
    }),
  );
});
