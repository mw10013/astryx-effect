// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Stack`, ported from Astryx 0.7.35 `Stack/Stack.tsx` to an Effect
 * UI view function. The styles are Astryx's own `stack()` and padding styles;
 * only the private overflow style is copied.
 */

import {
  paddingBlockEndStyles,
  paddingBlockStartStyles,
  paddingInlineEndStyles,
  paddingInlineStartStyles,
} from "@astryxdesign/core/Layout/padding.stylex";
import {
  type SpacingStep,
  stack,
  type StackCrossAlignment,
  type StackDirection,
  type StackMainAlignment,
  type StackWrap,
} from "@astryxdesign/core/Stack/stack.stylex";
import type { SizeValue } from "@astryxdesign/core/utils";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";

import {
  elementOf,
  type ElementOf,
  type OmittedProps,
  sharedOmissions,
  withStyleX,
  withThemeProps,
} from "./internal.ts";

// Copied from Astryx 0.7.35 `Stack/Stack.tsx`, which keeps it private.
const overflowStyles = stylex.create({
  scrollable: {
    overflow: "auto",
  },
});

// Copied from Astryx 0.7.35 `Layout/paddedEdgeReset.stylex.ts`.
export const paddedEdgeReset = stylex.create({
  inlineStart: { "--container-padding-inline-start": "initial" },
  inlineEnd: { "--container-padding-inline-end": "initial" },
  blockStart: { "--container-padding-block-start": "initial" },
  blockEnd: { "--container-padding-block-end": "initial" },
});

/** Every main-axis and cross-axis value; which apply depends on `direction`. */
export type StackAlignment = StackMainAlignment | StackCrossAlignment;

/** The tags a stack renders as. */
export type StackElement =
  | "div"
  | "span"
  | "section"
  | "header"
  | "footer"
  | "nav"
  | "ul"
  | "ol"
  | "li";

/** The props every stack shares, without its direction and alignment. */
export interface StackBaseProps<T extends StackElement = "div"> {
  /** Spacing between items, a step of the spacing scale. */
  readonly gap?: SpacingStep | undefined;
  /** Inner padding on all sides, a step of the spacing scale. */
  readonly padding?: SpacingStep | undefined;
  /** Inline padding; overrides `padding` on the inline axis. */
  readonly paddingInline?: SpacingStep | undefined;
  /** Inline-start padding; overrides `paddingInline` and `padding`. */
  readonly paddingInlineStart?: SpacingStep | undefined;
  /** Inline-end padding; overrides `paddingInline` and `padding`. */
  readonly paddingInlineEnd?: SpacingStep | undefined;
  /** Block padding; overrides `padding` on the block axis. */
  readonly paddingBlock?: SpacingStep | undefined;
  /** Block-start padding; overrides `paddingBlock` and `padding`. */
  readonly paddingBlockStart?: SpacingStep | undefined;
  /** Block-end padding; overrides `paddingBlock` and `padding`. */
  readonly paddingBlockEnd?: SpacingStep | undefined;
  /** Scrolls overflowing content (`overflow: auto`). */
  readonly isScrollable?: boolean | undefined;
  /** Numbers are pixels; strings are used as written. */
  readonly width?: SizeValue | undefined;
  /** Numbers are pixels; strings are used as written. */
  readonly height?: SizeValue | undefined;
  /** Numbers are pixels; strings are used as written. */
  readonly maxWidth?: SizeValue | undefined;
  /** Numbers are pixels; strings are used as written. */
  readonly minHeight?: SizeValue | undefined;
  /** Whether items wrap; Astryx's default is `nowrap`. */
  readonly wrap?: StackWrap | undefined;
  /** The element to render, `div` by default. */
  readonly as?: T | undefined;
  /** StyleX styles merged after the stack's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export interface StackProps<
  T extends StackElement = "div",
> extends StackBaseProps<T> {
  /** `vertical` by default. */
  readonly direction?: StackDirection | undefined;
  /** The main axis of a horizontal stack, the cross axis of a vertical one. */
  readonly hAlign?: StackAlignment | undefined;
  /** The cross axis of a horizontal stack, the main axis of a vertical one. */
  readonly vAlign?: StackAlignment | undefined;
  /** The main axis (`justify-content`) in either direction. */
  readonly justify?: StackMainAlignment | undefined;
  /** The cross axis (`align-items`) in either direction. */
  readonly align?: StackCrossAlignment | undefined;
}

export const StackOmittedProps = {
  children: sharedOmissions.children,
  className: sharedOmissions.className,
  style: sharedOmissions.style,
  ref: sharedOmissions.ref,
} satisfies OmittedProps;

const size = (value: SizeValue | undefined) =>
  typeof value === "number" ? `${String(value)}px` : value;

/**
 * Arranges items in a row or a column. Returns the element's builder, so the
 * caller chains `.children(...)`.
 */
export const Stack = <M, T extends StackElement = "div">(
  h: Html.H<M>,
  props: StackProps<T> = {},
): ElementOf<M, T> => {
  const direction = props.direction ?? "vertical";
  const horizontal = direction === "horizontal";
  const hAlign = props.hAlign ?? (horizontal ? props.justify : props.align);
  const vAlign = props.vAlign ?? (horizontal ? props.align : props.justify);
  // Astryx casts the same way: each axis takes the values `direction` allows.
  const mainAlign = (horizontal ? hAlign : vAlign) as
    | StackMainAlignment
    | undefined;
  const crossAlign = (horizontal ? vAlign : hAlign) as
    | StackCrossAlignment
    | undefined;
  // Most specific wins, per edge: edge prop, then axis prop, then `padding`.
  const inlineStart =
    props.paddingInlineStart ?? props.paddingInline ?? props.padding;
  const inlineEnd =
    props.paddingInlineEnd ?? props.paddingInline ?? props.padding;
  const blockStart =
    props.paddingBlockStart ?? props.paddingBlock ?? props.padding;
  const blockEnd = props.paddingBlockEnd ?? props.paddingBlock ?? props.padding;
  return withStyleX(
    withThemeProps(elementOf(h, props.as ?? ("div" as T)), "stack", {
      direction,
      gap: props.gap,
      wrap: props.wrap,
    }),
    [
      ...stack({
        direction,
        ...(crossAlign !== undefined && { crossAlign }),
        ...(mainAlign !== undefined && { mainAlign }),
        ...(props.gap !== undefined && { gap: props.gap }),
        ...(props.wrap !== undefined && { wrap: props.wrap }),
      }),
      inlineStart !== undefined && paddingInlineStartStyles[inlineStart],
      inlineEnd !== undefined && paddingInlineEndStyles[inlineEnd],
      blockStart !== undefined && paddingBlockStartStyles[blockStart],
      blockEnd !== undefined && paddingBlockEndStyles[blockEnd],
      (inlineStart ?? 0) !== 0 && paddedEdgeReset.inlineStart,
      (inlineEnd ?? 0) !== 0 && paddedEdgeReset.inlineEnd,
      (blockStart ?? 0) !== 0 && paddedEdgeReset.blockStart,
      (blockEnd ?? 0) !== 0 && paddedEdgeReset.blockEnd,
      props.isScrollable === true && overflowStyles.scrollable,
      props.xstyle,
    ],
    {
      width: size(props.width),
      height: size(props.height),
      maxWidth: size(props.maxWidth),
      minHeight: size(props.minHeight),
    },
  );
};
