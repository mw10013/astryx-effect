// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Divider`, ported from Astryx 0.7.35 `Divider/Divider.tsx` and
 * built on the kit's `Separator`, which writes `role="separator"`,
 * `aria-orientation` and `data-orientation`. The styles are copied from
 * Astryx's file, which keeps them private.
 *
 * A string `label` names the separator through `aria-label`, as Spinner's
 * does, where Astryx points `aria-labelledby` at the drawn label. A label
 * that is not a string leaves the separator unnamed; the caller chains
 * `aria-label` on the returned builder.
 *
 * Left out: a numeric label, which Astryx draws and this port takes as a
 * string.
 */

import type { DividerVariant } from "@astryxdesign/core/Divider";
import {
  borderVars,
  colorVars,
  spacingVars,
  typeScaleVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import * as KitSeparator from "effect/ui/kit/Separator";
import type * as View from "effect/ui/View";

import {
  elementOf,
  type ElementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";

export type { DividerVariant } from "@astryxdesign/core/Divider";

export type DividerOrientation = "horizontal" | "vertical";

// Copied from Astryx 0.7.35 `Divider/Divider.tsx`.
const baseStyles = stylex.create({
  horizontal: {
    display: "flex",
    alignItems: "center",
    width: "100%",
  },
  vertical: {
    display: "inline-flex",
    flexDirection: "column",
    alignItems: "center",
    height: "100%",
  },
});

// Copied from Astryx 0.7.35 `Divider/Divider.tsx`.
const lineStyles = stylex.create({
  horizontalLine: {
    height: borderVars["--border-width"],
    flexGrow: 1,
    flexShrink: 1,
  },
  verticalLine: {
    width: borderVars["--border-width"],
    flexGrow: 1,
    flexShrink: 1,
  },
  subtle: {
    backgroundColor: colorVars["--color-border"],
  },
  strong: {
    backgroundColor: colorVars["--color-border-emphasized"],
  },
  // A variant a theme adds draws the subtle line until the theme paints the
  // root. That paint makes the `calc()` invalid, so the line is transparent.
  themeAdded: {
    backgroundColor: `color-mix(in srgb, ${colorVars["--color-border"]} calc(100% * var(--_divider-root-paint, 1)), transparent)`,
  },
});

// Copied from Astryx 0.7.35 `Divider/Divider.tsx`.
const labelStyles = stylex.create({
  label: {
    // Keeps the root's paint from a divider in the label.
    "--_divider-root-paint": "initial",
    flexShrink: 0,
    paddingInline: spacingVars["--spacing-3"],
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    color: colorVars["--color-text-secondary"],
  },
  verticalLabel: {
    paddingInline: 0,
    paddingBlock: spacingVars["--spacing-3"],
  },
});

// Copied from Astryx 0.7.35 `Divider/Divider.tsx`.
const fullBleedStyles = stylex.create({
  horizontal: {
    marginInlineStart: "calc(-1 * var(--container-padding-inline-start, 0px))",
    marginInlineEnd: "calc(-1 * var(--container-padding-inline-end, 0px))",
    width:
      "calc(100% + var(--container-padding-inline-start, 0px) + var(--container-padding-inline-end, 0px))",
  },
  vertical: {
    marginBlockStart: "calc(-1 * var(--container-padding-block-start, 0px))",
    marginBlockEnd: "calc(-1 * var(--container-padding-block-end, 0px))",
    height:
      "calc(100% + var(--container-padding-block-start, 0px) + var(--container-padding-block-end, 0px))",
  },
});

export interface DividerProps<M> {
  /** `horizontal` by default. */
  readonly orientation?: DividerOrientation | undefined;
  /** Drawn centered on the line, in small secondary text. */
  readonly label?: View.Content<M> | string | undefined;
  /** The line's weight: `subtle` by default, or `strong`. */
  readonly variant?: DividerVariant | undefined;
  /** Reaches past the container's padding to its edges. */
  readonly isFullBleed?: boolean | undefined;
  /** StyleX styles merged after the divider's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const DividerOmittedProps = {} satisfies OmittedProps;

/**
 * A line between sections of content, with an optional label at its center.
 * Returns the separator's builder.
 */
export const Divider = <M>(
  h: Html.H<M>,
  props: DividerProps<M> = {},
): ElementOf<M, "div"> => {
  const orientation = props.orientation ?? "horizontal";
  const variant = props.variant ?? "subtle";
  const isHorizontal = orientation === "horizontal";
  const { label } = props;
  const hasLabel = label !== undefined && label !== "";
  const line = () =>
    withStyleX(elementOf(h, "div"), [
      isHorizontal ? lineStyles.horizontalLine : lineStyles.verticalLine,
      lineStyles.themeAdded,
      lineStyles[variant],
    ]);
  const root = withStyleX(
    withThemeProps(elementOf(h, "div"), "divider", { variant, orientation }),
    [
      isHorizontal ? baseStyles.horizontal : baseStyles.vertical,
      props.isFullBleed === true &&
        (isHorizontal ? fullBleedStyles.horizontal : fullBleedStyles.vertical),
      props.xstyle,
    ],
  ).attr(
    "aria-label",
    typeof label === "string" && hasLabel ? label : undefined,
  );
  return KitSeparator.Separator(h, {
    element: root,
    props: { orientation },
  }).children(
    line(),
    hasLabel &&
      withStyleX(elementOf(h, "div"), [
        labelStyles.label,
        !isHorizontal && labelStyles.verticalLabel,
      ]).children(label),
    hasLabel && line(),
  );
};
