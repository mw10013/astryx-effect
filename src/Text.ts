// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Text`, ported from Astryx 0.7.35 `Text/Text.tsx`.
 *
 * A theme adds types and colors of its own as Astryx's do: the app augments
 * `CustomTextTypes` in `@astryxdesign/core/theme` and `TextColorMap` in
 * `@astryxdesign/core/Text`, and the theme styles `type:<name>` and
 * `color:<name>`.
 *
 * Left out: the context that tells a `Link` inside a clamped text to keep the
 * clamp.
 */

import {
  capsizeStyles,
  colorStyles,
  decorationStyles,
  defaultWeightByTypeStyles,
  displayStyles,
  justifyStyles,
  sizeByTypeStyles,
  sizeStyles,
  tabularNumbersStyle,
  textWrapStyles,
  truncationStyles,
  weightStyles,
  wordBreakStyles,
} from "@astryxdesign/core/Text/text.stylex";
import type {
  TextColor,
  TextSize,
  TextType,
  TextWeight,
} from "@astryxdesign/core/theme";
import type * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";

import {
  elementOf,
  type ElementOf,
  type OmittedProps,
  sharedOmissions,
  styleNamed,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { TruncateTooltip } from "./truncateTooltip.ts";

export { TrackTruncation } from "./truncateTooltip.ts";

export type {
  TextColor,
  TextSize,
  TextType,
  TextWeight,
} from "@astryxdesign/core/theme";
export type TextDisplay = keyof typeof displayStyles;
export type TextJustify = keyof typeof justifyStyles;
export type TextWordBreak = keyof typeof wordBreakStyles;
export type TextWrap = keyof typeof textWrapStyles;

/** The tags a `Text` renders as; `h1` to `h3` give display types heading semantics. */
export type TextElement = "span" | "p" | "div" | "label" | "h1" | "h2" | "h3";

export interface TextProps<T extends TextElement = "span"> {
  /** Sets size, weight and line height from the theme; `body` by default. */
  readonly type?: TextType | undefined;
  /** Overrides the type's font size and keeps the rest of the type. */
  readonly size?: TextSize | undefined;
  /** `secondary` for `supporting`, `inherit` for `inherit`, else `primary`. */
  readonly color?: TextColor | undefined;
  /** Overrides the type's font weight. */
  readonly weight?: TextWeight | undefined;
  /** `inline` by default; `block` whenever `maxLines` is above 0. */
  readonly display?: TextDisplay | undefined;
  /** Text alignment, in logical values; `start` by default. */
  readonly justify?: TextJustify | undefined;
  /** Lines shown before an ellipsis cuts the text; 0, the default, shows all. */
  readonly maxLines?: number | undefined;
  /** Distinguishes tooltip anchors in a view with several clipped texts. */
  readonly key?: string | undefined;
  readonly hasCapsize?: boolean | undefined;
  readonly hasTruncateTooltip?:
    | boolean
    | "above"
    | "below"
    | "start"
    | "end"
    | undefined;
  /** How a cut text breaks, `break-word` by default. */
  readonly wordBreak?: TextWordBreak | undefined;
  readonly textWrap?: TextWrap | undefined;
  readonly hasTabularNumbers?: boolean | undefined;
  readonly hasStrikethrough?: boolean | undefined;
  /** The element to render, `span` by default. */
  readonly as?: T | undefined;
  /** StyleX styles merged after the text's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const TextOmittedProps = {
  children: sharedOmissions.children,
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
const DEFAULT_COLOR: Partial<Record<TextType, TextColor>> = {
  supporting: "secondary",
  inherit: "inherit",
};

/**
 * Text in one of the theme's types. Returns the builder, so the caller chains
 * `.children(...)`.
 */
export const Text = <M, T extends TextElement = "span">(
  h: Html.H<M>,
  props: TextProps<T> = {},
): ElementOf<M, T> => {
  const type = props.type ?? "body";
  const color = props.color ?? DEFAULT_COLOR[type] ?? "primary";
  const maxLines = props.maxLines ?? 0;
  const justify = props.justify ?? "start";
  const wordBreak = props.wordBreak ?? "break-word";
  const text = withStyleX(
    withThemeProps(elementOf(h, props.as ?? ("span" as T)), "text", {
      type,
      size: props.size,
      color,
    }),
    [
      styleNamed(colorStyles, color, "primary"),
      styleNamed(sizeByTypeStyles, type, "body"),
      props.size !== undefined && sizeStyles[props.size],
      styleNamed(defaultWeightByTypeStyles, type, "body"),
      props.weight !== undefined && weightStyles[props.weight],
      maxLines === 1
        ? truncationStyles.singleLine
        : maxLines > 1
          ? truncationStyles.multiLine
          : displayStyles[
              props.hasCapsize ? "block" : (props.display ?? "inline")
            ],
      maxLines > 0 && wordBreakStyles[wordBreak],
      props.textWrap !== undefined && textWrapStyles[props.textWrap],
      justify !== "start" && justifyStyles[justify],
      props.hasCapsize === true && capsizeStyles.enabled,
      props.hasStrikethrough === true && decorationStyles.strikethrough,
      props.hasTabularNumbers === true && tabularNumbersStyle.enabled,
      props.xstyle,
    ],
    { webkitLineClamp: maxLines > 1 && String(maxLines) },
  );
  const tooltip = props.hasTruncateTooltip ?? false;
  if (tooltip === false || maxLines === 0) return text;
  return text.attr("id", h.id("text", props.key)).children(
    TruncateTooltip(h, {
      key: `text:${props.key ?? ""}`,
      props: { side: TOOLTIP_SIDE[tooltip === true ? "above" : tooltip] },
    }),
  );
};
