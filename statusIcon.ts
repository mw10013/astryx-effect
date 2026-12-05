// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's status glyphs as its `Icon` draws a registry name, ported from
 * Astryx 0.7.18 `Icon/Icon.tsx` (`IconFromRegistry`) and
 * `Icon/defaultIcons.tsx`: a sized, colored `<span>` around a 1em `<svg>`.
 * Decorative, as an `Icon` without a `label` is. Only the sizes and colors
 * the status icons use are copied.
 */

import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";

import { elementOf, withStyleX, withThemeProps } from "./internal.ts";

export type StatusType = "error" | "warning" | "success" | "info";

// Copied from Astryx 0.7.18 `Icon/defaultIcons.tsx`.
const GLYPHS: Record<StatusType, string> = {
  success:
    "M12 3a9 9 0 100 18 9 9 0 000-18zm4.06 6.56a.75.75 0 00-1.12-1l-3.94 4.4-1.94-1.94a.75.75 0 00-1.06 1.06l2.5 2.5a.75.75 0 001.09-.03l4.47-5z",
  error:
    "M12 3a9 9 0 100 18 9 9 0 000-18zm-2.47 5.47a.75.75 0 00-1.06 1.06L10.94 12l-2.47 2.47a.75.75 0 101.06 1.06L12 13.06l2.47 2.47a.75.75 0 101.06-1.06L13.06 12l2.47-2.47a.75.75 0 00-1.06-1.06L12 10.94l-2.47-2.47z",
  info: "M12 3a9 9 0 100 18 9 9 0 000-18zm0 4a1 1 0 100 2 1 1 0 000-2zm-.75 3.75a.75.75 0 011.5 0v5.5a.75.75 0 01-1.5 0v-5.5z",
  warning:
    "M10.29 3.86L2.07 19.05A2 2 0 003.78 22h16.44a2 2 0 001.71-2.95L13.71 3.86a2 2 0 00-3.42 0zM12 9a.75.75 0 01.75.75v4.5a.75.75 0 01-1.5 0v-4.5A.75.75 0 0112 9zm0 9a1 1 0 100-2 1 1 0 000 2z",
};

// Copied from Astryx 0.7.18 `Icon/Icon.tsx`.
const styles = stylex.create({
  span: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
});

// Copied from Astryx 0.7.18 `Icon/Icon.tsx`: `registrySizeStyles`.
const sizeStyles = stylex.create({
  sm: {
    width: "var(--_icon-width, 1rem)",
    height: "var(--_icon-height, 1rem)",
    fontSize: "min(var(--_icon-width, 1rem), var(--_icon-height, 1rem))",
  },
  md: {
    width: "var(--_icon-width, 1.25rem)",
    height: "var(--_icon-height, 1.25rem)",
    fontSize: "min(var(--_icon-width, 1.25rem), var(--_icon-height, 1.25rem))",
  },
});

// Copied from Astryx 0.7.18 `Icon/Icon.tsx`.
const colorStyles = stylex.create({
  success: { color: colorVars["--color-icon-success"] },
  error: { color: colorVars["--color-icon-error"] },
  warning: { color: colorVars["--color-icon-warning"] },
  inherit: { color: "inherit" },
});

/** The status glyph `type` at `size`, in its status color or `inherit`. */
export const StatusIcon = <M>(
  h: Html.H<M>,
  type: StatusType,
  size: keyof typeof sizeStyles,
  color: keyof typeof colorStyles,
) =>
  withStyleX(withThemeProps(elementOf(h, "span"), "icon", { size, color }), [
    styles.span,
    colorStyles[color],
    sizeStyles[size],
  ])
    .attr("aria-hidden", "true")
    .children(
      h.svg
        .attrs({
          xmlns: "http://www.w3.org/2000/svg",
          viewBox: "0 0 24 24",
          fill: "currentColor",
          width: "1em",
          height: "1em",
          "aria-hidden": "true",
        })
        .children(
          h.path.attrs({
            "fill-rule": "evenodd",
            "clip-rule": "evenodd",
            d: GLYPHS[type],
          }),
        ),
    );
