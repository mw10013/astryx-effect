// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Copied from Astryx 0.7.18 `motion/reducedMotion.stylex.ts`, which it keeps
 * private: the factor a transform's duration takes, zero under a theme that
 * reduces motion for everyone.
 */

import * as stylex from "@stylexjs/stylex";

export const reducedMotionTransform = stylex.defineConsts({
  factor: "(1 - var(--_astryx-reduced-motion, 0))",
  settle: "0.01s * var(--_astryx-reduced-motion, 0)",
});
