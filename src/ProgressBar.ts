// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `ProgressBar`, ported from Astryx 0.7.19
 * `ProgressBar/ProgressBar.tsx` and built on the kit's `Progress`. The styles
 * are copied from Astryx's file, which keeps them private.
 *
 * The value is the kit's: `props.value`, `props.max` and `props.valueText`,
 * as `effect/ui/kit/Progress` documents them. A `null` value is
 * indeterminate, where Astryx takes `isIndeterminate`, and `valueText` is the
 * caller's formatted value, where Astryx takes `formatValueLabel`. The look
 * props keep Astryx's names.
 *
 * The kit's `root` is the track, as Astryx's `role="progressbar"` is, and
 * its `label` and `value` parts are the label row's text. The fill is drawn
 * from the kit's `percentage` with Astryx's slide, not the kit's
 * `indicator`, whose inline width would override it.
 *
 * A mark sits at its value in the kit's `min` to `max` range.
 *
 * Left out: the touch layer (`ProgressBarTouch`) that moves the fill as
 * UIKit's does under a finger and keeps it 16px wide; a mark's tooltip and
 * tab stop, since the kit's `Tooltip` takes a button or a link as its
 * trigger. A mark is still named by its label.
 */

import type { ProgressBarVariant } from "@astryxdesign/core/ProgressBar";
import {
  colorVars,
  durationVars,
  easeVars,
  fontWeightVars,
  radiusVars,
  spacingVars,
  typeScaleVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import * as KitProgress from "effect/ui/kit/Progress";

import {
  elementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { reducedMotionTransform } from "./reducedMotion.stylex.ts";
import { visuallyHiddenStyles } from "./visuallyHidden.ts";

export type { ProgressBarVariant } from "@astryxdesign/core/ProgressBar";

// Copied from Astryx 0.7.19 `ProgressBar/ProgressBar.tsx`.
const indeterminateSlide = stylex.keyframes({
  "0%": { transform: "translateX(-100%)" },
  "100%": { transform: "translateX(250%)" },
});

// Copied from Astryx 0.7.19 `ProgressBar/ProgressBar.tsx`.
const indeterminateSlideRtl = stylex.keyframes({
  "0%": { transform: "translateX(100%)" },
  "100%": { transform: "translateX(-250%)" },
});

// Copied from Astryx 0.7.19 `ProgressBar/ProgressBar.tsx`.
const indeterminatePulse = stylex.keyframes({
  from: { opacity: 1 },
  to: { opacity: "var(--_progress-bar-pulse-floor)" },
});

// The reduced-motion pulse's vars, as Astryx 0.7.19 resolves them with no
// element: `progress.reducedMotionPulseMs` and its floor from
// `motion/uikit/progressBar.ts`, on `timing.curves.move`.
const PULSE_STYLE = {
  "--_progress-bar-pulse": "2000ms",
  "--_progress-bar-pulse-curve": "cubic-bezier(0.42, 0, 0.58, 1)",
  "--_progress-bar-pulse-floor": "0.84",
};

// Copied from Astryx 0.7.19 `ProgressBar/ProgressBar.tsx`, without the touch
// layer's `(pointer: coarse)` keys.
const styles = stylex.create({
  container: {
    display: "flex",
    flexDirection: "column",
    gap: spacingVars["--spacing-1"],
    width: "100%",
    minWidth: "48px",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "baseline",
  },
  label: {
    fontSize: typeScaleVars["--text-body-size"],
    lineHeight: typeScaleVars["--text-body-leading"],
    fontWeight: fontWeightVars["--font-weight-medium"],
    color: colorVars["--color-text-primary"],
  },
  labelDisabled: {
    color: colorVars["--color-text-disabled"],
  },
  valueLabel: {
    fontSize: typeScaleVars["--text-body-size"],
    lineHeight: typeScaleVars["--text-body-leading"],
    fontWeight: fontWeightVars["--font-weight-normal"],
    color: colorVars["--color-text-secondary"],
  },
  valueLabelDisabled: {
    color: colorVars["--color-text-disabled"],
  },
  visuallyHidden: {
    position: "absolute",
    width: "1px",
    height: "1px",
    padding: 0,
    margin: "-1px",
    overflow: "hidden",
    clip: "rect(0, 0, 0, 0)",
    whiteSpace: "nowrap",
    borderWidth: 0,
  },
  trackContainer: {
    position: "relative",
    width: "100%",
  },
  trackDisabled: {
    opacity: 0.5,
  },
  fillDisabled: {
    outlineColor: {
      default: null,
      "@media (forced-colors: active)": "GrayText",
    },
  },
  track: {
    width: "100%",
    height: "8px",
    backgroundColor: colorVars["--color-background-muted"],
    borderRadius: radiusVars["--radius-full"],
    overflow: "hidden",
  },
  fill: {
    width: {
      default: "100%",
      "@media (forced-colors: active)": "var(--_progress-bar-fill, 0%)",
    },
    height: "100%",
    outlineWidth: { default: null, "@media (forced-colors: active)": "1px" },
    outlineStyle: { default: null, "@media (forced-colors: active)": "solid" },
    outlineColor: {
      default: null,
      "@media (forced-colors: active)": "CanvasText",
    },
    outlineOffset: { default: null, "@media (forced-colors: active)": "-1px" },
    borderRadius: radiusVars["--radius-full"],
    transform: {
      default: "translateX(calc(var(--_progress-bar-fill, 0%) - 100%))",
      ":dir(rtl)": {
        default: "translateX(calc(100% - var(--_progress-bar-fill, 0%)))",
        "@media (forced-colors: active)": "none",
      },
      "@media (forced-colors: active)": "none",
    },
    willChange: {
      default: "transform",
      "@media (forced-colors: active)": "auto",
    },
    transitionProperty: {
      default: "transform",
      "@media (forced-colors: active)": "width",
    },
    transitionDuration: {
      default: `calc(${durationVars["--duration-medium"]} * ${reducedMotionTransform.factor})`,
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
  },
  indeterminateFill: {
    height: "100%",
    outlineWidth: { default: null, "@media (forced-colors: active)": "1px" },
    outlineStyle: { default: null, "@media (forced-colors: active)": "solid" },
    outlineColor: {
      default: null,
      "@media (forced-colors: active)": "CanvasText",
    },
    outlineOffset: { default: null, "@media (forced-colors: active)": "-1px" },
    width: {
      default: "40%",
      "@media (prefers-reduced-motion: reduce)": "100%",
    },
    borderRadius: radiusVars["--radius-full"],
    animationName: {
      default: indeterminateSlide,
      ":dir(rtl)": {
        default: indeterminateSlideRtl,
        "@media (prefers-reduced-motion: reduce)": indeterminatePulse,
      },
      "@media (prefers-reduced-motion: reduce)": indeterminatePulse,
    },
    animationDuration: {
      default: "1.5s",
      "@media (prefers-reduced-motion: reduce)": "var(--_progress-bar-pulse)",
    },
    animationTimingFunction: {
      default: "ease-in-out",
      "@media (prefers-reduced-motion: reduce)":
        "var(--_progress-bar-pulse-curve)",
    },
    animationDirection: {
      default: null,
      "@media (prefers-reduced-motion: reduce)": "alternate",
    },
    animationIterationCount: "infinite",
  },
  mark: {
    position: "absolute",
    top: "50%",
    width: "var(--_progressbar-mark-width, 2px)",
    height: "var(--_progressbar-mark-height, 8px)",
    transform: {
      default: "translate(-50%, -50%)",
      ":dir(rtl)": "translate(50%, -50%)",
    },
  },
});

type FillVariant = ProgressBarVariant | "disabled";

// Copied from Astryx 0.7.19 `ProgressBar/ProgressBar.tsx`.
const variantStyles: Record<FillVariant, stylex.StyleXStyles> = stylex.create({
  accent: { backgroundColor: colorVars["--color-accent"] },
  success: { backgroundColor: colorVars["--color-text-success"] },
  warning: { backgroundColor: colorVars["--color-text-warning"] },
  error: { backgroundColor: colorVars["--color-text-error"] },
  neutral: { backgroundColor: colorVars["--color-text-secondary"] },
  disabled: { backgroundColor: colorVars["--color-text-secondary"] },
});

// Copied from Astryx 0.7.19 `ProgressBar/ProgressBar.tsx`.
const markOnFillStyles: Record<FillVariant, stylex.StyleXStyles> =
  stylex.create({
    accent: { backgroundColor: colorVars["--color-on-accent"] },
    success: { backgroundColor: colorVars["--color-background-surface"] },
    warning: { backgroundColor: colorVars["--color-background-surface"] },
    error: { backgroundColor: colorVars["--color-background-surface"] },
    neutral: { backgroundColor: colorVars["--color-background-surface"] },
    disabled: { backgroundColor: colorVars["--color-background-surface"] },
  });

// Copied from Astryx 0.7.19 `ProgressBar/ProgressBar.tsx`.
const markOnTrackStyles = stylex.create({
  track: { backgroundColor: colorVars["--color-text-primary"] },
  trackDisabled: { backgroundColor: colorVars["--color-text-secondary"] },
});

/** A target drawn on the track, at a value in the bar's range. */
export interface ProgressBarMark {
  readonly value: number;
  /** Names the mark. */
  readonly label: string;
}

export interface ProgressBarLookProps {
  /** Names the bar; drawn above it unless `isLabelHidden`. */
  readonly label: string;
  /** Hides the label from view; it still names the bar. */
  readonly isLabelHidden?: boolean | undefined;
  /** Draws the kit's value text beside the label, unless indeterminate. */
  readonly hasValueLabel?: boolean | undefined;
  /** The fill's color, `accent` by default. */
  readonly variant?: ProgressBarVariant | undefined;
  /** Targets on the track, drawn unless indeterminate. */
  readonly marks?: readonly ProgressBarMark[] | undefined;
  /** Grays the fill and the text, for a canceled or inactive task. */
  readonly isDisabled?: boolean | undefined;
  /** StyleX styles merged after the container's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

/** The kit `Progress`'s `key` and `props`. */
export interface ProgressBarProps extends ProgressBarLookProps {
  /** Tells two bars under one parent apart. */
  readonly key?: string | undefined;
  readonly props: KitProgress.ProgressProps;
}

export const ProgressBarOmittedProps = {
  value: {
    rule: "kit-owns-it",
    reason: "The kit's `props.value`, required: the caller's Model holds it.",
  },
  max: { rule: "kit-owns-it", reason: "The kit's `props.max`." },
  isIndeterminate: {
    rule: "kit-owns-it",
    reason: "The kit's `props.value` of `null`.",
  },
  formatValueLabel: {
    rule: "kit-owns-it",
    reason: "The kit's `props.valueText`, which the caller formats.",
  },
} satisfies OmittedProps;

/** The kit's `Progress` with Astryx's look: the label row, then the track. */
export const ProgressBar = <M>(h: Html.H<M>, props: ProgressBarProps) =>
  KitProgress.Progress(h, {
    key: props.key,
    props: props.props,
    view: (progress) => {
      const variant = props.variant ?? "accent";
      const isDisabled = props.isDisabled === true;
      const isLabelHidden = props.isLabelHidden === true;
      const { percentage } = progress;
      const isIndeterminate = percentage === null;
      const showValueLabel = props.hasValueLabel === true && !isIndeterminate;
      const fillVariant: FillVariant = isDisabled ? "disabled" : variant;
      const span = (styled: stylex.StyleXArray<unknown>) =>
        withStyleX(elementOf(h, "span"), styled);
      const min = props.props.min ?? 0;
      const max = props.props.max ?? 100;
      const marks = isIndeterminate
        ? []
        : (props.marks ?? [])
            .filter((mark) => Number.isFinite(mark.value))
            .map((mark) => {
              const clamped = Math.min(Math.max(min, mark.value), max);
              const pct = max > min ? ((clamped - min) / (max - min)) * 100 : 0;
              return {
                label: mark.label,
                pct,
                isOnFill: percentage > 0 && pct <= percentage,
              };
            });
      return withStyleX(
        withThemeProps(elementOf(h, "div"), "progress-bar", { variant }),
        [styles.container, props.xstyle],
      ).children(
        !isLabelHidden || showValueLabel
          ? withStyleX(elementOf(h, "div"), styles.header).children(
              progress
                .label(
                  span([
                    styles.label,
                    isLabelHidden && styles.visuallyHidden,
                    isDisabled && styles.labelDisabled,
                  ]),
                )
                .children(props.label),
              showValueLabel &&
                progress.value(
                  span([
                    styles.valueLabel,
                    isDisabled && styles.valueLabelDisabled,
                  ]),
                ),
            )
          : progress
              .label(span(visuallyHiddenStyles.visuallyHidden))
              .children(props.label),
        withStyleX(elementOf(h, "div"), styles.trackContainer).children(
          progress
            .root(
              withStyleX(
                withThemeProps(elementOf(h, "div"), "progress-bar-track", {}),
                [styles.track, isDisabled && styles.trackDisabled],
              ),
            )
            .children(
              isIndeterminate
                ? withStyleX(
                    withThemeProps(elementOf(h, "div"), "progress-bar-fill", {
                      variant: fillVariant,
                    }),
                    [
                      styles.indeterminateFill,
                      variantStyles[fillVariant],
                      isDisabled && styles.fillDisabled,
                    ],
                    PULSE_STYLE,
                  )
                : withStyleX(
                    withThemeProps(elementOf(h, "div"), "progress-bar-fill", {
                      variant: fillVariant,
                    }),
                    [
                      styles.fill,
                      variantStyles[fillVariant],
                      isDisabled && styles.fillDisabled,
                    ],
                    { "--_progress-bar-fill": `${String(percentage)}%` },
                  ),
            ),
          ...marks.map((mark) =>
            withStyleX(
              withThemeProps(elementOf(h, "span"), "progress-bar-mark", {
                variant: fillVariant,
                placement: mark.isOnFill ? "fill" : "track",
              }),
              [
                styles.mark,
                mark.isOnFill
                  ? markOnFillStyles[fillVariant]
                  : isDisabled
                    ? markOnTrackStyles.trackDisabled
                    : markOnTrackStyles.track,
              ],
              { insetInlineStart: `${String(mark.pct)}%` },
            ).attrs({ role: "img", "aria-label": mark.label }),
          ),
        ),
      );
    },
  });
