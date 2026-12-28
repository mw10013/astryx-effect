// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's scroll edge fade, ported from Astryx 0.7.35
 * `hooks/scrollEdgeFade.ts`: a scroll viewport fades each inline edge that
 * hides content.
 *
 * A viewport that does not overflow has no active timeline, so it gets no
 * mask.
 *
 * Left out: the fade in a browser without scroll-driven animations, where the
 * animation lasts 0s; the layers that keep a classic scrollbar out of the
 * fade, which need measuring.
 */

import { spacingVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";

const LENGTH = spacingVars["--spacing-8"];
const START = `transparent, black var(--_scroll-fade-start, ${LENGTH})`;
const END = `black calc(100% - var(--_scroll-fade-end, ${LENGTH})), transparent`;

// The switch near each end is under a pixel even in a line of 100,000 characters.
const ltr = stylex.keyframes({
  "0%": { maskImage: `linear-gradient(to right, ${END})` },
  "0.0001%": { maskImage: `linear-gradient(to right, ${START}, ${END})` },
  "99.9999%": { maskImage: `linear-gradient(to right, ${START}, ${END})` },
  "100%": { maskImage: `linear-gradient(to right, ${START})` },
});
const rtl = stylex.keyframes({
  "0%": { maskImage: `linear-gradient(to left, ${END})` },
  "0.0001%": { maskImage: `linear-gradient(to left, ${START}, ${END})` },
  "99.9999%": { maskImage: `linear-gradient(to left, ${START}, ${END})` },
  "100%": { maskImage: `linear-gradient(to left, ${START})` },
});

const styles = stylex.create({
  fade: {
    animationName: {
      default: ltr,
      ":dir(rtl)": {
        default: rtl,
        ":focus-visible": "none",
        "@media (forced-colors: active)": "none",
      },
      ":focus-visible": "none",
      "@media (forced-colors: active)": "none",
    },
    animationTimeline: "scroll(self inline)",
    animationTimingFunction: "linear",
    scrollPaddingInline: LENGTH,
  },
});

export const scrollEdgeFade = styles.fade;

/** Turns the fade off at one edge, where something pinned covers it. */
export const scrollEdgeFadeOff = stylex.create({
  start: { "--_scroll-fade-start": "0px" },
  end: { "--_scroll-fade-end": "0px" },
});
