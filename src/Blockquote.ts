// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Blockquote`, ported from Astryx 0.7.35
 * `Blockquote/Blockquote.tsx`: quoted text beside a rule at its start, with
 * the source under it. The styles are copied, since Astryx keeps them private.
 */

import {
  colorVars,
  spacingVars,
  typeScaleVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import type * as View from "effect/ui/View";

import {
  elementOf,
  type ElementOf,
  isRenderable,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";

// Copied from Astryx 0.7.35 `Blockquote/Blockquote.tsx`.
const styles = stylex.create({
  root: {
    borderInlineStartWidth: spacingVars["--spacing-0-5"],
    borderInlineStartStyle: "solid",
    borderInlineStartColor: colorVars["--color-border-emphasized"],
    paddingInlineStart: spacingVars["--spacing-4"],
    color: colorVars["--color-text-secondary"],
    overflowWrap: "break-word",
    marginInlineStart: 0,
    marginInlineEnd: 0,
    marginBlockStart: 0,
    marginBlockEnd: 0,
  },
  cite: {
    display: "block",
    marginBlockStart: spacingVars["--spacing-2"],
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    fontStyle: "normal",
  },
});

export interface BlockquoteProps<M, R = never> {
  /** The source, drawn in a `<cite>` under the quote. */
  readonly cite?: View.Input<M, R> | undefined;
  /** StyleX styles merged after the quote's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const BlockquoteOmittedProps = {
  children: {
    rule: "kit-owns-it",
    reason: "The third argument, which `cite` follows.",
  },
} satisfies OmittedProps;

/** A quotation. Returns the `<blockquote>`'s builder, its content already drawn. */
export const Blockquote = <M, R = never>(
  h: Html.H<M>,
  props: BlockquoteProps<M, R>,
  children: View.Input<M, R>,
): ElementOf<M, "blockquote", R> =>
  withStyleX(withThemeProps(elementOf(h, "blockquote"), "blockquote", {}), [
    styles.root,
    props.xstyle,
  ]).children(
    children,
    isRenderable(props.cite) &&
      withStyleX(elementOf(h, "cite"), styles.cite).children(props.cite),
  );
