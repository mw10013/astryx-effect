// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's built-in glyphs, which a component draws by name when no theme
 * registers its own, copied from Astryx 0.7.19 `Icon/defaultIcons.tsx` and
 * drawn in a registry icon's box at `sm`, or `xsm` where Astryx asks for it.
 */

import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";

import { elementOf, withStyleX, withThemeProps } from "./internal.ts";

const GLYPHS = {
  close: "M6 6l12 12M6 18L18 6",
  chevronDown: "M6 9l6 6 6-6",
  chevronLeft: "M15 6l-6 6 6 6",
  chevronRight: "M9 6l6 6-6 6",
  check: "M5 13l4 4L19 7",
  menu: "M4 6h16M4 12h16M4 18h16",
  // Astryx draws `copy` as two paths; one path with both subpaths strokes the
  // same.
  arrowUp: "M12 19V5m0 0l-7 7m7-7l7 7",
  arrowDown: "M12 5v14m0 0l7-7m-7 7l-7-7",
  arrowsUpDown:
    "M3 7.5L7.5 3m0 0L12 7.5M7.5 3v13.5m13.5 0L16.5 21m0 0L12 16.5m4.5 4.5V7.5",
  funnel:
    "M12 3c2.755 0 5.455.232 8.083.678.533.09.917.556.917 1.096v1.044a2.25 2.25 0 01-.659 1.591l-5.432 5.432a2.25 2.25 0 00-.659 1.591v2.927a2.25 2.25 0 01-1.244 2.013L9.75 21v-6.568a2.25 2.25 0 00-.659-1.591L3.659 7.409A2.25 2.25 0 013 5.818V4.774c0-.54.384-1.006.917-1.096A48.32 48.32 0 0112 3z",
  copy: "M8 4v12a2 2 0 002 2h8a2 2 0 002-2V7.242a2 2 0 00-.602-1.43L16.083 2.57A2 2 0 0014.685 2H10a2 2 0 00-2 2z M16 18v2a2 2 0 01-2 2H6a2 2 0 01-2-2V9a2 2 0 012-2h2",
} as const;

export type DefaultIconName = keyof typeof GLYPHS;

// Astryx draws `menu` with a heavier stroke than its other glyphs.
const STROKE_WIDTHS: Partial<Record<DefaultIconName, string>> = { menu: "2" };

// Copied from Astryx 0.7.19 `Icon/Icon.tsx`: a registry icon's box at `xsm`
// and `sm`, and the colors it takes here.
const styles = stylex.create({
  span: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
});

const sizeStyles = stylex.create({
  xsm: {
    width: "var(--_icon-width, 0.75rem)",
    height: "var(--_icon-height, 0.75rem)",
    fontSize: "min(var(--_icon-width, 0.75rem), var(--_icon-height, 0.75rem))",
  },
  sm: {
    width: "var(--_icon-width, 1rem)",
    height: "var(--_icon-height, 1rem)",
    fontSize: "min(var(--_icon-width, 1rem), var(--_icon-height, 1rem))",
  },
});

export type DefaultIconSize = keyof typeof sizeStyles;

const colorStyles = stylex.create({
  inherit: { color: "inherit" },
  secondary: { color: colorVars["--color-icon-secondary"] },
  accent: { color: colorVars["--color-accent"] },
});

export type DefaultIconColor = keyof typeof colorStyles;

/**
 * The glyph `name` at `size`, `sm` by default, in `color`, with `xstyle`
 * after its own styles.
 */
export const DefaultIcon = <M>(
  h: Html.H<M>,
  name: DefaultIconName,
  color: DefaultIconColor,
  xstyle?: stylex.StyleXArray<unknown>,
  size: DefaultIconSize = "sm",
) =>
  withStyleX(withThemeProps(elementOf(h, "span"), "icon", { size, color }), [
    styles.span,
    sizeStyles[size],
    colorStyles[color],
    xstyle,
  ])
    .attr("aria-hidden", "true")
    .children(
      h.svg
        .attrs({
          xmlns: "http://www.w3.org/2000/svg",
          viewBox: "0 0 24 24",
          fill: "none",
          stroke: "currentColor",
          "stroke-width": STROKE_WIDTHS[name] ?? "1.5",
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
          width: "1em",
          height: "1em",
          "aria-hidden": "true",
        })
        .children(h.path.attr("d", GLYPHS[name])),
    );
