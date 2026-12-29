// Copyright (c) Meta Platforms, Inc. and affiliates.

import * as stylex from "@stylexjs/stylex";

/** The sizes of Astryx 0.7.35 `internal/reorderHandle.stylex.ts`. */
export const reorderHandle = stylex.defineConsts({
  grip: "1rem",
  /** How far the pointer's target reaches past the grip. */
  targetReach: "max(4px, (24px - 1rem) / 2)",
  touchReach: "calc((44px - 1rem) / 2)",
});
