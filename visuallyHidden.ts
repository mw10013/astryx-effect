// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Copied from Astryx 0.7.17 `VisuallyHidden/VisuallyHidden.tsx`, which keeps
 * its styles private.
 */

import * as stylex from "@stylexjs/stylex";

export const visuallyHiddenStyles = stylex.create({
  visuallyHidden: {
    position: "absolute",
    width: 1,
    height: 1,
    margin: -1,
    padding: 0,
    overflow: "hidden",
    clip: "rect(0, 0, 0, 0)",
    whiteSpace: "nowrap",
    borderStyle: "none",
    insetBlockStart: 0,
    insetInlineStart: 0,
    pointerEvents: "none",
    userSelect: "none",
  },
});
