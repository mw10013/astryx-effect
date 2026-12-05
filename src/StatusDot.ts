// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `StatusDot`, ported from Astryx 0.7.19 `StatusDot/StatusDot.tsx`:
 * an 8px dot in a status color, named by `label` as an image, that can pulse
 * and can hold an icon. The styles are copied, since Astryx keeps them
 * private.
 */

import type { StatusDotVariant } from "@astryxdesign/core/StatusDot";
import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import type * as View from "effect/ui/View";

import {
  elementOf,
  type ElementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";

export type { StatusDotVariant } from "@astryxdesign/core/StatusDot";

// Copied from Astryx 0.7.19 `StatusDot/StatusDot.tsx`.
const pulseKeyframes = stylex.keyframes({
  "0%": { opacity: 1 },
  "50%": { opacity: 0.5 },
  "100%": { opacity: 1 },
});

const DOT_SIZE = 8;

// Copied from Astryx 0.7.19 `StatusDot/StatusDot.tsx`.
const styles = stylex.create({
  base: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: "50%",
    flexShrink: 0,
    width: `${String(DOT_SIZE)}px`,
    height: `${String(DOT_SIZE)}px`,
  },
  pulsing: {
    animationName: pulseKeyframes,
    animationDuration: "2s",
    animationTimingFunction: "ease-in-out",
    animationIterationCount: "infinite",
  },
  reducedMotion: {
    "@media (prefers-reduced-motion: reduce)": {
      animationName: "none",
    },
  },
  icon: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    lineHeight: 0,
    width: `${String(DOT_SIZE)}px`,
    height: `${String(DOT_SIZE)}px`,
  },
});

const FORCED_OUTLINE = {
  outlineWidth: { default: null, "@media (forced-colors: active)": "1px" },
  outlineStyle: { default: null, "@media (forced-colors: active)": "solid" },
  outlineColor: {
    default: null,
    "@media (forced-colors: active)": "CanvasText",
  },
  outlineOffset: { default: null, "@media (forced-colors: active)": "-1px" },
} as const;

// Copied from Astryx 0.7.19 `StatusDot/StatusDot.tsx`.
const variants = stylex.create({
  success: {
    backgroundColor: colorVars["--color-icon-success"],
    color: colorVars["--color-background-surface"],
    ...FORCED_OUTLINE,
  },
  warning: {
    backgroundColor: colorVars["--color-icon-warning"],
    color: colorVars["--color-background-surface"],
    ...FORCED_OUTLINE,
  },
  error: {
    backgroundColor: colorVars["--color-icon-error"],
    color: colorVars["--color-background-surface"],
    ...FORCED_OUTLINE,
  },
  accent: {
    backgroundColor: colorVars["--color-accent"],
    color: colorVars["--color-on-accent"],
  },
  neutral: {
    backgroundColor: colorVars["--color-icon-secondary"],
    color: colorVars["--color-background-surface"],
  },
});

export interface StatusDotProps<M> {
  /** The status color. */
  readonly variant: StatusDotVariant;
  /** Names the dot, as an image, for assistive tech. */
  readonly label: string;
  /** Fades the dot in and out, unless the user reduces motion. */
  readonly isPulsing?: boolean | undefined;
  /** Drawn centered in the dot, in the variant's ink. */
  readonly icon?: View.Input<M> | undefined;
  /** StyleX styles merged after the dot's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const StatusDotOmittedProps = {
  tooltip: {
    rule: "out-of-scope",
    reason:
      "The kit's `Tooltip` triggers only on a button or a link, and the dot is an image; wrap the dot in one, or set a `title`.",
  },
} satisfies OmittedProps;

const isRenderable = (input: unknown): boolean =>
  input !== undefined &&
  input !== null &&
  typeof input !== "boolean" &&
  input !== "";

/** A status dot with Astryx's look. Returns the dot's `<span>` builder. */
export const StatusDot = <M>(
  h: Html.H<M>,
  props: StatusDotProps<M>,
): ElementOf<M, "span"> => {
  const isPulsing = props.isPulsing === true;
  return withStyleX(
    withThemeProps(elementOf(h, "span"), "status-dot", {
      variant: props.variant,
    }),
    [
      styles.base,
      variants[props.variant],
      isPulsing && styles.pulsing,
      isPulsing && styles.reducedMotion,
      props.xstyle,
    ],
  )
    .attr("role", "img")
    .attr("aria-label", props.label)
    .children(
      isRenderable(props.icon) &&
        withStyleX(elementOf(h, "span"), [styles.icon])
          .attr("aria-hidden", "true")
          .children(props.icon),
    );
};
