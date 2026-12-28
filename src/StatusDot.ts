// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `StatusDot`, ported from Astryx 0.7.35 `StatusDot/StatusDot.tsx`:
 * an 8px dot in a status color, named by `label` as an image, that can pulse
 * and can hold an icon. The styles are copied, since Astryx keeps them
 * private.
 */

import type { StatusDotVariant } from "@astryxdesign/core/StatusDot";
import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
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
import { TruncateTooltip } from "./truncateTooltip.ts";
import { VisuallyHidden } from "./VisuallyHidden.ts";
export type { StatusDotVariant } from "@astryxdesign/core/StatusDot";

// Copied from Astryx 0.7.35 `StatusDot/StatusDot.tsx`.
const pulseKeyframes = stylex.keyframes({
  "0%": { opacity: 1 },
  "50%": { opacity: 0.5 },
  "100%": { opacity: 1 },
});

const DOT_SIZE = 8;

// Copied from Astryx 0.7.35 `StatusDot/StatusDot.tsx`.
const styles = stylex.create({
  base: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: "50%",
    flexShrink: 0,
    width: `${String(DOT_SIZE)}px`,
    height: `${String(DOT_SIZE)}px`,
    outlineWidth: { default: null, "@media (forced-colors: active)": "1px" },
    outlineStyle: { default: null, "@media (forced-colors: active)": "solid" },
    outlineColor: {
      default: null,
      "@media (forced-colors: active)": "CanvasText",
    },
    outlineOffset: { default: null, "@media (forced-colors: active)": "-1px" },
  },
  hosted: { pointerEvents: "auto" },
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

// Copied from Astryx 0.7.35 `StatusDot/StatusDot.tsx`.
const variants = stylex.create({
  success: {
    backgroundColor: colorVars["--color-icon-success"],
    color: colorVars["--color-background-surface"],
  },
  warning: {
    backgroundColor: colorVars["--color-icon-warning"],
    color: colorVars["--color-background-surface"],
  },
  error: {
    backgroundColor: colorVars["--color-icon-error"],
    color: colorVars["--color-background-surface"],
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

export interface StatusDotLookProps<M> {
  /** The status color. */
  readonly variant: StatusDotVariant;
  /** Names the dot, as an image, for assistive tech. */
  readonly label: string;
  /** An explanation shown on hover or keyboard focus. */
  readonly tooltip?: string | undefined;
  /** Fades the dot in and out, unless the user reduces motion. */
  readonly isPulsing?: boolean | undefined;
  /** Drawn centered in the dot, in the variant's ink. */
  readonly icon?: View.Input<M> | undefined;
  /** StyleX styles merged after the dot's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export interface StatusDotProps<M> extends StatusDotLookProps<M> {
  /** Distinguishes dots with the same tooltip label under one parent. */
  readonly key?: string | undefined;
  /** Inside another control the dot adds no tab stop and leaves taps to its host. */
  readonly hosted?: boolean | undefined;
}

export const StatusDotOmittedProps = {} satisfies OmittedProps;

/** A status dot with Astryx's look. Returns the dot's `<span>` builder. */
export const StatusDot = <M>(
  h: Html.H<M>,
  props: StatusDotProps<M>,
): ElementOf<M, "span"> => {
  const key = `status:${props.key ?? props.label}`;
  const explanation = props.tooltip === props.label ? undefined : props.tooltip;
  const isPulsing = props.isPulsing === true;
  return withStyleX(
    withThemeProps(elementOf(h, "span"), "status-dot", {
      variant: props.variant,
    }),
    [
      styles.base,
      props.hosted && styles.hosted,
      variants[props.variant],
      isPulsing && styles.pulsing,
      isPulsing && styles.reducedMotion,
      Boolean(props.tooltip) &&
        !props.hosted &&
        focusOutlineStyles.focusVisible,
      props.xstyle,
    ],
  )
    .attr("id", props.tooltip ? h.id("status", key) : undefined)
    .attr("tabindex", props.tooltip && !props.hosted ? "0" : undefined)
    .attr("aria-description", props.hosted ? undefined : explanation)
    .attr("role", props.hosted ? undefined : "img")
    .attr("aria-label", props.hosted ? undefined : props.label)
    .children(
      props.hosted &&
        VisuallyHidden(h).children(
          props.label,
          explanation ? ` ${explanation}` : null,
        ),
      props.tooltip
        ? TruncateTooltip(h, {
            key,
            props: {
              text: props.tooltip,
              side: "top",
              hoverOnly: props.hosted,
            },
          })
        : null,
      isRenderable(props.icon) &&
        withStyleX(elementOf(h, "span"), [styles.icon])
          .attr("aria-hidden", "true")
          .children(props.icon),
    );
};
