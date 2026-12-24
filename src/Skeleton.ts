// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Skeleton`, ported from Astryx 0.7.35 `Skeleton/Skeleton.tsx` to an
 * Effect UI view function: a block that pulses while content loads. The
 * styles and the stepped pulse are copied, since Astryx keeps them private.
 */

import {
  colorVars,
  durationVars,
  radiusVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";

import {
  elementOf,
  type ElementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";

// Copied from Astryx 0.7.35 `Skeleton/Skeleton.tsx`.
const DELAY_TIME = 1000;
const STAGGER_TIME = 100;

// Copied from Astryx 0.7.35 `Skeleton/Skeleton.tsx`: ten opacity steps written
// as holds joined by 0.01% ramps, which every engine runs off the main thread.
const skeletonFade = stylex.keyframes({
  "0%": { opacity: 0.25 },
  "9.99%": { opacity: 0.25 },
  "10%": { opacity: 0.325 },
  "19.99%": { opacity: 0.325 },
  "20%": { opacity: 0.4 },
  "29.99%": { opacity: 0.4 },
  "30%": { opacity: 0.475 },
  "39.99%": { opacity: 0.475 },
  "40%": { opacity: 0.55 },
  "49.99%": { opacity: 0.55 },
  "50%": { opacity: 0.625 },
  "59.99%": { opacity: 0.625 },
  "60%": { opacity: 0.7 },
  "69.99%": { opacity: 0.7 },
  "70%": { opacity: 0.775 },
  "79.99%": { opacity: 0.775 },
  "80%": { opacity: 0.85 },
  "89.99%": { opacity: 0.85 },
  "90%": { opacity: 0.925 },
  "100%": { opacity: 0.925 },
});

// Copied from Astryx 0.7.35 `Skeleton/Skeleton.tsx`.
const styles = stylex.create({
  root: {
    display: "block",
    backgroundColor: {
      default: colorVars["--color-skeleton"],
      "@media (prefers-contrast: more) and (not (forced-colors: active))": `color-mix(in srgb, ${colorVars["--color-skeleton"]}, ${colorVars["--color-text-primary"]} 30%)`,
      "@media (forced-colors: active)": "GrayText",
    },
    opacity: {
      default: 0.25,
      "@media (forced-colors: active)": 1,
    },
  },
  animate: {
    animationDirection: "alternate",
    animationDuration: `var(--_astryx-pre-tempo-duration-medium-max, ${durationVars["--duration-medium-max"]})`,
    animationIterationCount: "infinite",
    animationName: {
      default: skeletonFade,
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    animationTimingFunction: "linear",
  },
});

// Copied from Astryx 0.7.35 `Skeleton/Skeleton.tsx`.
const radiusStyles = stylex.create({
  none: { borderRadius: 0 },
  0: { borderRadius: radiusVars["--radius-none"] },
  1: { borderRadius: radiusVars["--radius-inner"] },
  2: { borderRadius: radiusVars["--radius-element"] },
  3: { borderRadius: radiusVars["--radius-container"] },
  4: { borderRadius: radiusVars["--radius-container"] },
  rounded: { borderRadius: radiusVars["--radius-full"] },
});

export type SkeletonRadius = keyof typeof radiusStyles;

export interface SkeletonProps {
  /** Pixels for a number, any CSS length for a string; `100%` by default. */
  readonly width?: number | string | undefined;
  /** Pixels for a number, any CSS length for a string; `100%` by default. */
  readonly height?: number | string | undefined;
  /** A radius token; `3`, the container radius, by default. */
  readonly radius?: SkeletonRadius | undefined;
  /** Delays the pulse 100 ms per step after its first 1000 ms, for a wave. */
  readonly index?: number | undefined;
  /** `true` by default: the region around the skeleton says it is busy. */
  readonly "aria-hidden"?: boolean | undefined;
  /** StyleX styles merged after the skeleton's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const SkeletonOmittedProps = {} satisfies OmittedProps;

const length = (value: number | string): string =>
  typeof value === "number" ? `${String(value)}px` : value;

/** A pulsing placeholder that previews the shape of content while it loads. */
export const Skeleton = <M>(
  h: Html.H<M>,
  props: SkeletonProps = {},
): ElementOf<M, "span"> =>
  withStyleX(
    withThemeProps(elementOf(h, "span"), "skeleton", {}),
    [
      styles.root,
      styles.animate,
      radiusStyles[props.radius ?? 3],
      props.xstyle,
    ],
    {
      width: length(props.width ?? "100%"),
      height: length(props.height ?? "100%"),
      animationDelay: `${String(DELAY_TIME + STAGGER_TIME * (props.index ?? 0))}ms`,
    },
  ).attr("aria-hidden", props["aria-hidden"] === false ? "false" : "true");
