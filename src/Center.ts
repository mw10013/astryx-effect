// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Center`, ported from Astryx 0.7.35 `Center/Center.tsx`. The
 * padding styles are Astryx's own; the flex styles are copied from Astryx's
 * file, which keeps them private. The sizes are inline styles, as `Stack`'s
 * are, where Astryx sets them through a dynamic StyleX style.
 */

import {
  paddingBlockEndStyles,
  paddingBlockStartStyles,
  paddingInlineEndStyles,
  paddingInlineStartStyles,
} from "@astryxdesign/core/Layout/padding.stylex";
import type { SpacingStep } from "@astryxdesign/core/Stack/stack.stylex";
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
import { paddedEdgeReset } from "./Stack.ts";

export type CenterAxis = "both" | "horizontal" | "vertical";

// Copied from Astryx 0.7.35 `Center/Center.tsx`.
const styles = stylex.create({
  base: {
    display: "flex",
  },
  inline: {
    display: "inline-flex",
  },
  alignItemsCenter: {
    alignItems: "center",
  },
  justifyContentCenter: {
    justifyContent: "center",
  },
});

export interface CenterProps {
  /** The axis to center on: `both` by default, `horizontal` or `vertical`. */
  readonly axis?: CenterAxis | undefined;
  /** A number is pixels; a string is any CSS length. */
  readonly width?: SizeValue | undefined;
  readonly height?: SizeValue | undefined;
  readonly maxWidth?: SizeValue | undefined;
  readonly minHeight?: SizeValue | undefined;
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
  /** `inline-flex` in place of `flex`, to center within a line of text. */
  readonly isInline?: boolean | undefined;
  /** StyleX styles merged after the center's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const CenterOmittedProps = {
  children: sharedOmissions.children,
} satisfies OmittedProps;

const size = (value: SizeValue | undefined) =>
  typeof value === "number" ? `${String(value)}px` : value;

/**
 * Centers its children on one axis or both. Returns the `div`'s builder, so
 * the caller chains `.children(...)`.
 */
export const Center = <M>(
  h: Html.H<M>,
  props: CenterProps = {},
): ElementOf<M, "div"> => {
  const axis = props.axis ?? "both";
  // Most specific wins, per edge: edge prop, then axis prop, then `padding`.
  const inlineStart =
    props.paddingInlineStart ?? props.paddingInline ?? props.padding;
  const inlineEnd =
    props.paddingInlineEnd ?? props.paddingInline ?? props.padding;
  const blockStart =
    props.paddingBlockStart ?? props.paddingBlock ?? props.padding;
  const blockEnd = props.paddingBlockEnd ?? props.paddingBlock ?? props.padding;
  return withStyleX(
    withThemeProps(elementOf(h, "div"), "center", { axis }),
    [
      props.isInline === true ? styles.inline : styles.base,
      axis !== "horizontal" && styles.alignItemsCenter,
      axis !== "vertical" && styles.justifyContentCenter,
      inlineStart !== undefined && paddingInlineStartStyles[inlineStart],
      inlineEnd !== undefined && paddingInlineEndStyles[inlineEnd],
      blockStart !== undefined && paddingBlockStartStyles[blockStart],
      blockEnd !== undefined && paddingBlockEndStyles[blockEnd],
      (inlineStart ?? 0) !== 0 && paddedEdgeReset.inlineStart,
      (inlineEnd ?? 0) !== 0 && paddedEdgeReset.inlineEnd,
      (blockStart ?? 0) !== 0 && paddedEdgeReset.blockStart,
      (blockEnd ?? 0) !== 0 && paddedEdgeReset.blockEnd,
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
