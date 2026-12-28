// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Badge`, ported from Astryx 0.7.35 `Badge/Badge.tsx` to an Effect
 * UI view function: a one-line pill holding an optional leading icon and a
 * label that cuts itself with an ellipsis. The styles are copied, since
 * Astryx keeps them private.
 *
 * A string or number label is also the badge's `title`, so a cut label stays
 * readable, and gives the label its own direction, as Astryx's does.
 */

import type { BadgeVariant } from "@astryxdesign/core/Badge";
import { stableClassName } from "@astryxdesign/core/naming";
import {
  colorVars,
  fontWeightVars,
  radiusVars,
  spacingVars,
  typeScaleVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import type * as View from "effect/ui/View";

import {
  classOf,
  elementOf,
  type ElementOf,
  isRenderable,
  type OmittedProps,
  styleNamed,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { cutTextDirection, truncatedTextStyles } from "./textDirection.ts";

export type { BadgeVariant } from "@astryxdesign/core/Badge";

// Copied from Astryx 0.7.35 `Badge/Badge.tsx`.
const styles = stylex.create({
  base: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: spacingVars["--spacing-1"],
    height: spacingVars["--spacing-5"],
    paddingBlock: 0,
    paddingInline: spacingVars["--spacing-2"],
    borderRadius: radiusVars["--radius-full"],
    fontFamily: "inherit",
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    fontWeight: fontWeightVars["--font-weight-medium"],
    whiteSpace: "nowrap",
    width: "fit-content",
    maxWidth: "100%",
    minWidth: 0,
  },
  grows: {
    minHeight: "1lh",
  },
  label: {
    overflow: "hidden",
    textOverflow: "ellipsis",
    minWidth: 0,
    unicodeBidi: "isolate",
  },
});

// Forced colors replace status fills with Canvas; this boundary keeps the
// fill's shape visible.
const FORCED_OUTLINE = {
  outlineWidth: { default: null, "@media (forced-colors: active)": "1px" },
  outlineStyle: { default: null, "@media (forced-colors: active)": "solid" },
  outlineColor: {
    default: null,
    "@media (forced-colors: active)": "CanvasText",
  },
  outlineOffset: { default: null, "@media (forced-colors: active)": "-1px" },
} as const;

// Copied from Astryx 0.7.35 `Badge/Badge.tsx`.
const variants = stylex.create({
  neutral: {
    backgroundColor: `var(--_button-on-fill, ${colorVars["--color-neutral"]})`,
    color: `var(--_button-fill, ${colorVars["--color-text-primary"]})`,
  },
  info: {
    backgroundColor: colorVars["--color-info"],
    color: colorVars["--color-on-info"],
    ...FORCED_OUTLINE,
  },
  success: {
    backgroundColor: colorVars["--color-success"],
    color: colorVars["--color-on-success"],
    ...FORCED_OUTLINE,
  },
  warning: {
    backgroundColor: colorVars["--color-warning"],
    color: colorVars["--color-on-warning"],
    ...FORCED_OUTLINE,
  },
  error: {
    backgroundColor: colorVars["--color-error"],
    color: colorVars["--color-on-error"],
    ...FORCED_OUTLINE,
  },
  blue: {
    backgroundColor: colorVars["--color-background-blue"],
    color: colorVars["--color-text-blue"],
  },
  cyan: {
    backgroundColor: colorVars["--color-background-cyan"],
    color: colorVars["--color-text-cyan"],
  },
  green: {
    backgroundColor: colorVars["--color-background-green"],
    color: colorVars["--color-text-green"],
  },
  orange: {
    backgroundColor: colorVars["--color-background-orange"],
    color: colorVars["--color-text-orange"],
  },
  pink: {
    backgroundColor: colorVars["--color-background-pink"],
    color: colorVars["--color-text-pink"],
  },
  purple: {
    backgroundColor: colorVars["--color-background-purple"],
    color: colorVars["--color-text-purple"],
  },
  red: {
    backgroundColor: colorVars["--color-background-red"],
    color: colorVars["--color-text-red"],
  },
  teal: {
    backgroundColor: colorVars["--color-background-teal"],
    color: colorVars["--color-text-teal"],
  },
  yellow: {
    backgroundColor: colorVars["--color-background-yellow"],
    color: colorVars["--color-text-yellow"],
  },
});

export interface BadgeProps<M> {
  /** `neutral` by default; the semantic variants are solid, the colors tinted. */
  readonly variant?: BadgeVariant | undefined;
  /** The badge's text, or a count. */
  readonly label: View.Input<M> | number;
  /** Drawn before the label. */
  readonly icon?: View.Input<M> | undefined;
  /** StyleX styles merged after the badge's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

/**
 * The classes `Badge` draws with, for a badge built outside a view, such as a
 * token in a chat composer's editor.
 */
export const badgeClasses = (variant: BadgeVariant = "neutral") => ({
  badge: `${stableClassName("badge")} ${classOf([styles.base, styles.grows, styleNamed(variants, variant)])}`,
  label: classOf(styles.label),
});

export const BadgeOmittedProps = {} satisfies OmittedProps;

/** A status or category label with Astryx's look. Returns the badge's builder. */
export const Badge = <M>(
  h: Html.H<M>,
  props: BadgeProps<M>,
): ElementOf<M, "span"> => {
  const variant = props.variant ?? "neutral";
  const { label } = props;
  const title =
    typeof label === "number"
      ? String(label)
      : typeof label === "string" && label.length > 0
        ? label
        : undefined;
  const dir = cutTextDirection(label);
  return withStyleX(
    withThemeProps(elementOf(h, "span"), "badge", { variant }),
    [
      styles.base,
      isRenderable(label) && styles.grows,
      styleNamed(variants, variant),
      props.xstyle,
    ],
  )
    .attr("title", title)
    .children(
      props.icon,
      withStyleX(elementOf(h, "span"), [
        styles.label,
        dir !== undefined && truncatedTextStyles.pageAlign,
      ])
        .attr("dir", dir)
        .children(typeof label === "number" ? String(label) : label),
    );
};
