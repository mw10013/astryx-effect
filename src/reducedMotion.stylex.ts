// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Copied from Astryx 0.7.35 `motion/reducedMotion.stylex.ts`, which it keeps
 * private: the factor a transform's duration takes, zero under a theme that
 * reduces motion for everyone, and the scale of a press, none under one.
 */

import * as stylex from "@stylexjs/stylex";

export const reducedMotionTransform = stylex.defineConsts({
  factor: "(1 - var(--_astryx-reduced-motion, 0))",
  settle: "0.01s * var(--_astryx-reduced-motion, 0)",
  pressScale:
    "scale(calc(1 - (1 - var(--_astryx-press-scale, 0.98)) * (1 - var(--_astryx-reduced-motion, 0))))",
});
