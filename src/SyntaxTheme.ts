// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `SyntaxTheme`, ported from Astryx 0.7.35
 * `theme/syntax/SyntaxTheme.tsx`: the colors of the code inside it. The
 * themes, `defineSyntaxTheme` and the presets are Astryx's own, from
 * `@astryxdesign/core/theme/syntax`.
 *
 * It takes its content as a function of `h`, `view: (h) => …`, as `Theme` does.
 */

import {
  type SyntaxThemeDefinition,
  syntaxThemeStyle,
  type SyntaxThemeTokenKey,
} from "@astryxdesign/core/theme/syntax";
import { formatColor, parseColor } from "@astryxdesign/core/utils";
import type * as Html from "effect/ui/html/Html";
import type * as View from "effect/ui/View";

import { elementOf, type OmittedProps } from "./internal.ts";
import { type Scope, scopeOf, ScopeProvider } from "./scope.ts";
import { themeOf, type ThemeValues } from "./Theme.ts";

export type {
  SyntaxThemeDefinition,
  SyntaxThemeTokenKey,
} from "@astryxdesign/core/theme/syntax";

export interface SyntaxThemeProps<M, R = never> {
  /** Tells two `SyntaxTheme`s in one view apart. */
  readonly key?: string | undefined;
  /** From `defineSyntaxTheme`, or a preset, such as `dracula`. */
  readonly theme: SyntaxThemeDefinition;
  /** Draws the content with the `h` it is given, which carries the theme. */
  readonly view: (h: Html.H<M>) => View.Content<M, R>;
}

export const SyntaxThemeOmittedProps = {
  children: {
    rule: "react-runtime",
    reason: "`view` draws the content: its `h` carries the theme.",
  },
} satisfies OmittedProps;

/** Draws `view` with a syntax theme's colors for its code. */
export const SyntaxTheme = <M, R = never>(
  h: Html.H<M>,
  { key, theme, view }: SyntaxThemeProps<M, R>,
) =>
  elementOf(h, "div")
    .style(syntaxThemeStyle(theme))
    .attr("data-astryx-syntax-theme", theme.name)
    .children(ScopeProvider(h, { key, patch: { syntaxTheme: theme }, view }));

/** A syntax theme's colors, for what CSS cannot reach, such as a canvas. */
export interface SyntaxThemeValues {
  readonly name: string;
  /** The side in use, from the nearest `Theme`. */
  readonly mode: "light" | "dark";
  readonly token: (name: SyntaxThemeTokenKey) => string;
  readonly tokens: Readonly<Record<SyntaxThemeTokenKey, string>>;
}

// Copied from Astryx 0.7.35 `theme/syntax/defineSyntaxTheme.ts`:
// `resolveSyntaxTokenForMode`.
const onSide = (
  value: string | readonly [light: string, dark: string],
  mode: "light" | "dark",
): string => {
  if (typeof value !== "string") return mode === "dark" ? value[1] : value[0];
  const pair = /^light-dark\((?<light>[^,]+),(?<dark>[^)]+)\)$/u.exec(value);
  return pair?.groups?.[mode]?.trim() ?? value;
};

/** The strength of Astryx's default diff rows: the muted tokens at 25%. */
const DIFF_TINT = 0.25;

const tintOf = (color: string): string | undefined => {
  const parsed = parseColor(color);
  return parsed === null
    ? undefined
    : formatColor({ ...parsed, a: parsed.a * DIFF_TINT });
};

type Inputs = Readonly<
  Record<string, Parameters<typeof onSide>[0] | undefined>
>;

/** What a slot the theme leaves out takes: its CSS default, as a value. */
const defaultOf = (
  key: string,
  { punctuation }: Inputs,
  page: ThemeValues,
): string | undefined => {
  switch (key) {
    case "added-marker":
    case "removed-marker": {
      return punctuation === undefined
        ? undefined
        : onSide(punctuation, page.mode);
    }
    case "added": {
      return tintOf(page.token("--color-success-muted"));
    }
    case "removed": {
      return tintOf(page.token("--color-error-muted"));
    }
    default: {
      return undefined;
    }
  }
};

const values = new WeakMap<Scope, SyntaxThemeValues>();

/**
 * Astryx's `useSyntaxTheme`: the nearest `SyntaxTheme`'s colors as plain
 * values, or `null` outside one.
 */
export const syntaxThemeOf = (h: object): SyntaxThemeValues | null => {
  const scope = scopeOf(h);
  const theme = scope.syntaxTheme;
  if (theme === undefined) return null;
  const known = values.get(scope);
  if (known !== undefined) return known;
  const page = themeOf(h);
  const { __inputTokens: written } = theme;
  const inputs: Inputs = written;
  const tokens = Object.fromEntries(
    Object.entries(theme.tokens).map(([key, css]) => {
      const input = inputs[key];
      return [
        key,
        input === undefined
          ? (defaultOf(key, inputs, page) ?? css)
          : onSide(input, page.mode),
      ];
    }),
  ) as Record<SyntaxThemeTokenKey, string>;
  const resolved = {
    name: theme.name,
    mode: page.mode,
    token: (name: SyntaxThemeTokenKey) => tokens[name],
    tokens,
  };
  values.set(scope, resolved);
  return resolved;
};
