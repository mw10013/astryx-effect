// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Copied from Astryx 0.7.35 `Layer/layerViewportInset.stylex.ts`: an anchored
 * layer's viewport gutter and the size caps derived from it. Astryx exports
 * it, but with its `defineConsts` already compiled to a plain object, so
 * StyleX has no values to inline: a rule that reads Astryx's copy compiles to
 * a `var()` nothing defines, and the browser drops the cap.
 */

import * as stylex from "@stylexjs/stylex";

// `defineConsts` admits only static values, so the spacing token is named by
// its custom property rather than through `spacingVars`; it is the same
// `--spacing-4` every other gutter in core reads.
const SPACING = "var(--spacing-4)";

const INSET_BLOCK_START = "var(--astryx-layer-inset-block-start, 0px)";
const INSET_BLOCK_END = "var(--astryx-layer-inset-block-end, 0px)";
const INSET_INLINE_START = "var(--astryx-layer-inset-inline-start, 0px)";
const INSET_INLINE_END = "var(--astryx-layer-inset-inline-end, 0px)";
// Each layer's own style declares the room the software keyboard leaves it
// (useLayer.tsx's `keyboardCap`, from useLayerKeyboardClearance.ts). An
// uncapped layer declares a limit out of reach.
const KEYBOARD_CAP_PROPERTY = "--_layer-keyboard-max-block-size";

const GUTTER_BLOCK_START = `calc(max(${SPACING}, env(safe-area-inset-top, 0px)) + ${INSET_BLOCK_START})`;
const GUTTER_BLOCK_END = `calc(max(${SPACING}, env(safe-area-inset-bottom, 0px)) + ${INSET_BLOCK_END})`;
const GUTTER_INLINE_LEFT = `calc(max(${SPACING}, env(safe-area-inset-left, 0px)) + ${INSET_INLINE_START})`;
const GUTTER_INLINE_RIGHT = `calc(max(${SPACING}, env(safe-area-inset-right, 0px)) + ${INSET_INLINE_END})`;
// A flipped layer may land on either inline side, so one gutter serves both
// edges: the larger safe-area inset plus the larger app inset.
const GUTTER_INLINE = `calc(max(${SPACING}, env(safe-area-inset-left, 0px), env(safe-area-inset-right, 0px)) + max(${INSET_INLINE_START}, ${INSET_INLINE_END}))`;
// The positional gutter on the block axis is an inset the flip tactics mirror
// between the two edges, so one value serves both: the larger of the two.
const GUTTER_BLOCK = `calc(max(${SPACING}, env(safe-area-inset-top, 0px), env(safe-area-inset-bottom, 0px)) + max(${INSET_BLOCK_START}, ${INSET_BLOCK_END}))`;

/**
 * The viewport gutter and the caps derived from it. Every value has an
 * `env()`-less fallback for engines without safe-area support; pair them as
 * `stylex.firstThatWorks(`calc(${cap})`, `calc(${capFallback})`)`. Pass
 * each inside a `calc()` (or another function), never as a bare reference: a
 * constant reference compiles to a `var()`, and `firstThatWorks` folds two
 * `var()` arguments into one `var(cap, capFallback)` whose constant is never
 * inlined, so every engine would take the fallback.
 */
export const layerViewportInset = stylex.defineConsts({
  /** Gutter from the block-start viewport edge. */
  gutterBlockStart: GUTTER_BLOCK_START,
  /** Gutter from the block-end viewport edge. */
  gutterBlockEnd: GUTTER_BLOCK_END,
  /** Gutter from either inline viewport edge. */
  gutterInline: GUTTER_INLINE,
  /** Positional gutter from either block viewport edge: the larger of the two. */
  gutterBlock: GUTTER_BLOCK,
  gutterBlockFallback: `calc(${SPACING} + max(${INSET_BLOCK_START}, ${INSET_BLOCK_END}))`,
  gutterBlockStartFallback: `calc(${SPACING} + ${INSET_BLOCK_START})`,
  gutterBlockEndFallback: `calc(${SPACING} + ${INSET_BLOCK_END})`,
  gutterInlineFallback: `calc(${SPACING} + max(${INSET_INLINE_START}, ${INSET_INLINE_END}))`,
  /** The largest inline size a layer may take: the viewport minus both gutters. */
  maxInlineSize: `calc(100vi - ${GUTTER_INLINE_LEFT} - ${GUTTER_INLINE_RIGHT})`,
  maxInlineSizeFallback: `calc(100vw - ${SPACING} - ${SPACING} - ${INSET_INLINE_START} - ${INSET_INLINE_END})`,
  /**
   * The largest block size a layer may take: the viewport minus both
   * gutters. It is no more than the room the software keyboard leaves while
   * it caps the layer.
   */
  maxBlockSize: `min(calc(100dvb - ${GUTTER_BLOCK_START} - ${GUTTER_BLOCK_END}), var(${KEYBOARD_CAP_PROPERTY}, 100dvb))`,
  maxBlockSizeFallback: `min(calc(100vh - ${SPACING} - ${SPACING} - ${INSET_BLOCK_START} - ${INSET_BLOCK_END}), var(${KEYBOARD_CAP_PROPERTY}, 100vh))`,
});
