// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's built-in glyphs, which a component draws by name when no theme
 * registers its own, copied from Astryx 0.7.19 `Icon/defaultIcons.tsx` and
 * drawn in a registry icon's box at `sm`.
 */

import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";

import { elementOf, withStyleX, withThemeProps } from "./internal.ts";

const GLYPHS = {
  close: "M6 6l12 12M6 18L18 6",
  chevronDown: "M6 9l6 6 6-6",
  chevronRight: "M9 6l6 6-6 6",
  check: "M5 13l4 4L19 7",
  // Astryx draws `copy` as two paths; one path with both subpaths strokes the
  // same.
  copy: "M8 4v12a2 2 0 002 2h8a2 2 0 002-2V7.242a2 2 0 00-.602-1.43L16.083 2.57A2 2 0 0014.685 2H10a2 2 0 00-2 2z M16 18v2a2 2 0 01-2 2H6a2 2 0 01-2-2V9a2 2 0 012-2h2",
} as const;

export type DefaultIconName = keyof typeof GLYPHS;

// Copied from Astryx 0.7.19 `Icon/Icon.tsx`: a registry icon's box at `sm`,
// and the colors it takes here.
const styles = stylex.create({
  span: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    width: "var(--_icon-width, 1rem)",
    height: "var(--_icon-height, 1rem)",
    fontSize: "min(var(--_icon-width, 1rem), var(--_icon-height, 1rem))",
  },
});

const colorStyles = stylex.create({
  inherit: { color: "inherit" },
  secondary: { color: colorVars["--color-icon-secondary"] },
  accent: { color: colorVars["--color-accent"] },
});

export type DefaultIconColor = keyof typeof colorStyles;

/** The glyph `name` at `sm`, in `color`, with `xstyle` after its own styles. */
export const DefaultIcon = <M>(
  h: Html.H<M>,
  name: DefaultIconName,
  color: DefaultIconColor,
  xstyle?: stylex.StyleXArray<unknown>,
) =>
  withStyleX(
    withThemeProps(elementOf(h, "span"), "icon", { size: "sm", color }),
    [styles.span, colorStyles[color], xstyle],
  )
    .attr("aria-hidden", "true")
    .children(
      h.svg
        .attrs({
          xmlns: "http://www.w3.org/2000/svg",
          viewBox: "0 0 24 24",
          fill: "none",
          stroke: "currentColor",
          "stroke-width": "1.5",
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
          width: "1em",
          height: "1em",
          "aria-hidden": "true",
        })
        .children(h.path.attr("d", GLYPHS[name])),
    );
