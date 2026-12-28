// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Theme`, ported from Astryx 0.7.35 `theme/Theme.tsx`: a theme and a
 * color mode for a part of a page.
 *
 * It takes its content as a function of `h`, `view: (h) => …`, and not as a
 * ready-made child. The `h` it hands over carries the theme, which `themeOf`,
 * a name's glyph and a theme's indicators read. A view built with the outer
 * `h` takes the theme's CSS, but not its glyphs or indicators.
 *
 * A theme from `defineTheme` puts its stylesheet in the page's `<head>`, on
 * the server too, once for any number of `Theme`s. A built theme's stylesheet
 * is the app's to import. An app that mounts with `head: false` adds
 * `theme.css()` itself.
 *
 * It never writes to `<html>`, which belongs to the app. The page's own theme
 * is the `data-astryx-theme` and `data-theme` the app writes there; a `Theme`
 * around the whole app serves glyphs and indicators.
 *
 * Under `mode: "system"` the scheme is `light` on the server and in the first
 * render, then what the browser shows. Colors never wait for it: they are CSS.
 *
 * Left out: the reader's text size from iOS (`dynamicType.ts`).
 */

import { colorDefaults } from "@astryxdesign/core/theme";
import { resolveThemeTokens } from "@astryxdesign/core/theme/tokens";
import {
  colorVars,
  focusVars,
  typeScaleVars,
  typographyVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Predicate from "effect/Predicate";
import * as Schema from "effect/Schema";
import * as SchemaGetter from "effect/SchemaGetter";
import * as Html from "effect/ui/html/Html";
import * as HtmlHead from "effect/ui/html/HtmlHead";
import * as Mount from "effect/ui/Mount";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";

import { elementOf, type OmittedProps, withStyleX } from "./internal.ts";
import { PREFERS_DARK, readsOfLook } from "./pageLook.ts";
import { type Scope, scopeOf, ScopeProvider } from "./scope.ts";
import type { ThemeDefinition } from "./themeDefinition.ts";

export {
  builtTheme,
  defineTheme,
  type DefineThemeInput,
  type GlyphRequest,
  type Indicator,
  type IndicatorProps,
  type ThemeDefinition,
  type ThemeGlyph,
  type ThemeIcons,
  type ThemeIndicators,
} from "./themeDefinition.ts";

export type ThemeMode = "system" | "light" | "dark";

// Copied from Astryx 0.7.35 `theme/Theme.tsx`.
const styles = stylex.create({
  base: {
    display: "contents",
    color: colorVars["--color-text-primary"],
    fontFamily: typographyVars["--font-family-body"],
    fontSize: typeScaleVars["--text-body-size"],
    lineHeight: typeScaleVars["--text-body-leading"],
    [focusVars["--focus-outline-color"]]: colorVars["--color-accent"],
  },
  light: { colorScheme: "light" },
  dark: { colorScheme: "dark" },
  system: { colorScheme: "light dark" },
});

/**
 * The class whose rule in Astryx's stylesheet declares every default color, so
 * a default follows this wrapper's mode where a build lowers `light-dark()`.
 */
const coreColors: unknown = Reflect.get(colorVars, "__varGroupHash__");

// Copied from Astryx 0.7.35 `theme/Theme.tsx`: `setsCoreColors`.
const setsCoreColors = ({
  tokens,
  __adaptationRules: written,
  __adaptations: authored,
}: ThemeDefinition): boolean => {
  const holdsColor = (values: object | undefined) =>
    Object.keys(values ?? {}).some((name) =>
      Object.hasOwn(colorDefaults, name),
    );
  return (
    holdsColor(tokens) ||
    (written?.some((rule) => holdsColor(rule.tokens)) ??
      authored?.rules.some(
        ({ value }) => value.color !== undefined || holdsColor(value.tokens),
      ) ??
      false)
  );
};

const ThemeSchema = Schema.declare(
  (value): value is ThemeDefinition => Predicate.hasProperty(value, "tokens"),
  {
    expected: "a theme from defineTheme",
    toCodecJson: () =>
      Schema.link<ThemeDefinition>()(Schema.String, {
        decode: SchemaGetter.forbidden(() => "a theme has no JSON form"),
        encode: SchemaGetter.transform(({ name }) => name),
      }),
  },
);

const Scheme = Schema.Literals(["light", "dark"]);

const ThemeMessage = UiSchema.TaggedEnum({ ReadScheme: { scheme: Scheme } });

/** Reports the side an element draws its colors in. */
const ReadScheme = Mount.makeStream(
  "Theme.ReadScheme",
  {},
  (element: HTMLElement) =>
    readsOfLook(element, (): typeof Scheme.Type => {
      const { colorScheme } = getComputedStyle(element);
      return colorScheme.includes("dark") &&
        (!colorScheme.includes("light") || matchMedia(PREFERS_DARK).matches)
        ? "dark"
        : "light";
    }),
);

const HeldTheme = Html.component({
  name: "AstryxTheme",
  props: Schema.Struct({
    theme: ThemeSchema,
    mode: Schema.Literals(["system", "light", "dark"]),
  }),
  model: Schema.Struct({ scheme: Schema.NullOr(Scheme) }),
  message: ThemeMessage,
  restore: false,
}).make({
  init: () => ({ scheme: null }),
  update: (_$, { scheme }) => ({ scheme }),
  head: ({ props }) =>
    props.theme.css === undefined ? [] : [HtmlHead.style(props.theme.css())],
  parts: (p, model) => ({
    scheme: model.scheme,
    root: p.part("div", (b) =>
      p.props.mode === "system"
        ? b.onMount(
            ReadScheme().pipe(
              Mount.map((scheme) => ThemeMessage.ReadScheme({ scheme })),
            ),
          )
        : b,
    ),
  }),
});

export interface ThemeProps<M, R = never> {
  /** Tells two `Theme`s in one view apart. */
  readonly key?: string | undefined;
  /** From `defineTheme`, or a built theme with its stylesheet imported. */
  readonly theme: ThemeDefinition;
  /**
   * `system` by default: the scheme around it, or the reader's own under a
   * `Theme` that sets `light` or `dark`.
   */
  readonly mode?: ThemeMode | undefined;
  /** Draws the content with the `h` it is given, which carries the theme. */
  readonly view: (h: Html.H<M>) => View.Content<M, R>;
}

export const ThemeOmittedProps = {
  children: {
    rule: "react-runtime",
    reason: "`view` draws the content: its `h` carries the theme.",
  },
} satisfies OmittedProps;

/** Draws `view` in a theme. */
export const Theme = <M, R = never>(
  h: Html.H<M>,
  { key, theme, mode = "system", view }: ThemeProps<M, R>,
) => {
  const around = scopeOf(h);
  const isForced = around.mode !== "system";
  const isColored = setsCoreColors(theme);
  return HeldTheme(h, {
    ...(key === undefined ? {} : { key }),
    props: { theme, mode },
    view: ({ root, scheme }) =>
      withStyleX(root(elementOf(h, "div")), [
        styles.base,
        mode === "light" && styles.light,
        mode === "dark" && styles.dark,
        mode === "system" && isForced && styles.system,
      ])
        .class(isColored ? String(coreColors) : undefined)
        .attr("data-astryx-theme", theme.name)
        .attr("data-astryx-theme-colors", isColored ? "" : undefined)
        .attr("data-theme", mode === "system" ? undefined : mode)
        .children(
          ScopeProvider(h, {
            patch: {
              theme,
              mode,
              scheme:
                mode === "system"
                  ? (scheme ?? (isForced ? "light" : around.scheme))
                  : mode,
            },
            view,
          }),
        ),
  });
};

/** A theme's values, for what CSS cannot reach, such as a canvas. */
export interface ThemeValues {
  /** The nearest theme's name, or `default`. */
  readonly name: string;
  /** The side in use, never `system`. */
  readonly mode: "light" | "dark";
  /** A token's value on that side, or `""` for a name no token has. */
  readonly token: (name: string) => string;
  readonly tokens: Readonly<Record<string, string>>;
}

const values = new WeakMap<Scope, ThemeValues>();

/**
 * Astryx's `useTheme`: the nearest `Theme`'s tokens as plain values. A drawing
 * that CSS can color uses the token itself, which needs no render to change.
 */
export const themeOf = (h: object): ThemeValues => {
  const scope = scopeOf(h);
  const known = values.get(scope);
  if (known !== undefined) return known;
  const { theme, scheme } = scope;
  const tokens = resolveThemeTokens(
    // Astryx reads only the tokens, which the two types share.
    theme as Parameters<typeof resolveThemeTokens>[0],
    { mode: scheme },
  );
  const resolved = {
    name: theme?.name ?? "default",
    mode: scheme,
    token: (name: string) => tokens[name] ?? "",
    tokens,
  };
  values.set(scope, resolved);
  return resolved;
};

/** Astryx's `useThemeName`: the nearest `Theme`'s name, or `null`. */
export const themeNameOf = (h: object): string | null =>
  scopeOf(h).theme?.name ?? null;
