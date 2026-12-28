// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Heading`, ported from Astryx 0.7.35 `Heading/Heading.tsx`, which
 * `Text` re-exports.
 *
 * `level` picks the element, `h1` to `h6`, and the size, unless a display
 * `type` sets the size. `accessibilityLevel` writes `aria-level` when it
 * differs from `level`.
 *
 * `hasTruncateTooltip`, a tooltip with the whole text of a heading `maxLines`
 * cuts, is off unless asked for, where Astryx's is on: it is a component, so
 * a view that draws several names each with a `key`.
 */

import type { HeadingLevel, HeadingType } from "@astryxdesign/core/Heading";
import {
  capsizeStyles,
  colorStyles,
  decorationStyles,
  defaultWeightByTypeStyles,
  displayStyles,
  justifyStyles,
  sizeByLevelStyles,
  sizeByTypeStyles,
  textWrapStyles,
  truncationStyles,
  weightStyles,
  wordBreakStyles,
} from "@astryxdesign/core/Text/text.stylex";
import type * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";

import {
  elementOf,
  type ElementOf,
  type OmittedProps,
  sharedOmissions,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import type {
  TextColor,
  TextDisplay,
  TextJustify,
  TextWeight,
  TextWordBreak,
  TextWrap,
} from "./Text.ts";
import { TruncateTooltip } from "./truncateTooltip.ts";

export type { HeadingLevel, HeadingType } from "@astryxdesign/core/Heading";

export const LEVEL_TO_TAG = {
  1: "h1",
  2: "h2",
  3: "h3",
  4: "h4",
  5: "h5",
  6: "h6",
} as const satisfies Record<HeadingLevel, Html.ContainerTag>;

/** The element a heading of level `L` renders as. */
export type HeadingElement<L extends HeadingLevel> = (typeof LEVEL_TO_TAG)[L];

export interface HeadingProps<L extends HeadingLevel = HeadingLevel> {
  /** The element, `h1` to `h6`, and the size unless `type` is set. */
  readonly level: L;
  /** A display size for the heading, which keeps its element. */
  readonly type?: HeadingType | undefined;
  /** Overrides the type's or the level's font weight. */
  readonly weight?: TextWeight | undefined;
  /** The level `aria-level` announces, when it differs from `level`. */
  readonly accessibilityLevel?: HeadingLevel | undefined;
  /** `primary` by default. */
  readonly color?: TextColor | undefined;
  /** `block` by default; `block` whenever `maxLines` is above 0. */
  readonly display?: TextDisplay | undefined;
  /** Lines shown before an ellipsis cuts the text; 0, the default, shows all. */
  readonly maxLines?: number | undefined;
  /**
   * Shows the whole text of a heading that `maxLines` cuts in a tooltip, on
   * hover, tap, or keyboard focus inside; `above`, or on the side named.
   * False by default.
   */
  readonly hasTruncateTooltip?:
    | boolean
    | "above"
    | "below"
    | "start"
    | "end"
    | undefined;
  /** Names the tooltip under its parent; two there each need one. */
  readonly key?: string | undefined;
  /** How a cut heading breaks, `break-word` by default. */
  readonly wordBreak?: TextWordBreak | undefined;
  readonly textWrap?: TextWrap | undefined;
  /** Text alignment, in logical values; `start` by default. */
  readonly justify?: TextJustify | undefined;
  /** Trims the space above the cap height and below the baseline. */
  readonly hasCapsize?: boolean | undefined;
  readonly hasStrikethrough?: boolean | undefined;
  /** StyleX styles merged after the heading's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const HeadingOmittedProps = {
  children: sharedOmissions.children,
  className: sharedOmissions.className,
  style: sharedOmissions.style,
  ref: sharedOmissions.ref,
  id: {
    rule: "kit-owns-it",
    reason: "An attribute on the returned builder.",
  },
} satisfies OmittedProps;

const TOOLTIP_SIDE = {
  above: "top",
  below: "bottom",
  start: "inline-start",
  end: "inline-end",
} as const;

/**
 * A heading at one of six levels. Returns the `h1` to `h6` builder, so the
 * caller chains `.children(...)`.
 */
export const Heading = <M, L extends HeadingLevel>(
  h: Html.H<M>,
  props: HeadingProps<L>,
): ElementOf<M, HeadingElement<L>> => {
  const { level, type, accessibilityLevel } = props;
  const color = props.color ?? "primary";
  const maxLines = props.maxLines ?? 0;
  const justify = props.justify ?? "start";
  const hasCapsize = props.hasCapsize === true;
  const wordBreak = props.wordBreak ?? "break-word";
  const display =
    maxLines > 0 || hasCapsize ? "block" : (props.display ?? "block");
  const heading = withStyleX(
    withThemeProps(elementOf(h, LEVEL_TO_TAG[level]), "heading", {
      level,
      color,
      type,
      weight: props.weight,
    }),
    [
      colorStyles[color],
      type === undefined ? sizeByLevelStyles[level] : sizeByTypeStyles[type],
      type !== undefined && defaultWeightByTypeStyles[type],
      props.weight !== undefined && weightStyles[props.weight],
      maxLines === 1
        ? truncationStyles.singleLine
        : maxLines > 1
          ? truncationStyles.multiLine
          : displayStyles[display],
      maxLines > 0 && wordBreakStyles[wordBreak],
      props.textWrap !== undefined && textWrapStyles[props.textWrap],
      justify !== "start" && justifyStyles[justify],
      hasCapsize && capsizeStyles.enabled,
      props.hasStrikethrough === true && decorationStyles.strikethrough,
      props.xstyle,
    ],
    { webkitLineClamp: maxLines > 1 && String(maxLines) },
  ).attr(
    "aria-level",
    accessibilityLevel !== undefined && accessibilityLevel !== level
      ? String(accessibilityLevel)
      : undefined,
  );
  const tooltip = props.hasTruncateTooltip ?? false;
  if (tooltip === false || maxLines === 0) return heading;
  return heading.attr("id", h.id("heading", props.key)).children(
    TruncateTooltip(h, {
      key: props.key,
      props: { side: TOOLTIP_SIDE[tooltip === true ? "above" : tooltip] },
    }),
  );
};
