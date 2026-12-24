// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * The look of Astryx's `Item` row, which its list rows (`CheckboxListItem`,
 * `RadioListItem`) draw: copied from Astryx 0.7.35 `Item/Item.tsx`, which
 * keeps it private. A row with a start slot, a label and description, and an
 * end slot.
 */

import {
  colorVars,
  durationVars,
  easeVars,
  radiusVars,
  spacingVars,
  typeScaleVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";

export type ItemDensity = "compact" | "balanced" | "spacious";
export type ItemAlign = "center" | "start" | "first-line";

// Copied from Astryx 0.7.35 `Item/Item.tsx`.
export const itemStyles = stylex.create({
  root: {
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-2"],
    "--_item-inset-inline": spacingVars["--spacing-2"],
    paddingInline: "var(--_item-inset-inline)",
    "--_item-marker-room": "0px",
    position: "relative",
    boxSizing: "border-box",
    textAlign: "start",
    borderRadius: radiusVars["--radius-element"],
  },
  alignStart: {
    alignItems: "flex-start",
  },
  alignFirstLine: {
    alignItems: "baseline",
  },
  firstLineSlot: {
    alignItems: "center",
    "::before": {
      content: stylex.firstThatWorks('"\u200B" / ""', '"\u200B"'),
      inlineSize: 0,
      overflow: "hidden",
      fontSize: typeScaleVars["--text-body-size"],
      lineHeight: typeScaleVars["--text-body-leading"],
    },
  },
  interactive: {
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    transitionProperty: "background-color",
    transitionDuration: durationVars["--duration-fast-min"],
    transitionTimingFunction: easeVars["--ease-standard"],
  },
  disabled: {
    cursor: "default",
    pointerEvents: "none",
  },
  disabledContent: {
    opacity: 0.5,
  },
  // For the button or link of an `align: "center"` row, which the app's CSS
  // can make taller than its text.
  centeredAction: {
    justifyContent: "center",
  },
  content: {
    display: "flex",
    flexDirection: "column",
    flex: 1,
    minWidth: 0,
    textAlign: "start",
    // Not Astryx's: the content is a `<label>`, which takes the row's
    // pointer, as Astryx's row does.
    cursor: "inherit",
  },
  label: {
    color: `var(--_item-label-color, ${colorVars["--color-text-primary"]})`,
    fontSize: typeScaleVars["--text-body-size"],
    lineHeight: typeScaleVars["--text-body-leading"],
  },
  description: {
    color: `var(--_item-description-color, ${colorVars["--color-text-secondary"]})`,
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
  },
  singleTruncate: {
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  startContent: {
    flex: "0 0 auto",
    display: "flex",
  },
  endContent: {
    flex: "0 0 auto",
    display: "flex",
    marginInlineStart: "auto",
  },
});

// Copied from Astryx 0.7.35 `Item/Item.tsx`.
export const densityStyles = stylex.create({
  compact: {
    paddingBlock: spacingVars["--spacing-1"],
  },
  balanced: {
    paddingBlock: spacingVars["--spacing-2"],
  },
  spacious: {
    paddingBlock: spacingVars["--spacing-3"],
    "--_item-inset-inline": spacingVars["--spacing-3"],
  },
});
