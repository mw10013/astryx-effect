// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Stepper` and `Step`, ported from Astryx 0.7.35
 * `Stepper/Stepper.tsx` and `Stepper/Step.tsx`. The styles and the two
 * progress glyphs are copied, since Astryx keeps them private.
 *
 * The steps are data, the third argument, and a step's index is its place in
 * the array. The caller owns `activeStep`. The component holds only what
 * nobody outside decides: its width, which picks the compact layout, and the
 * step it came from, which times the connector's fill.
 *
 * With `onStepPress`, each step is the kit's `Button`. A disabled one keeps
 * its tab stop. A step's `children` sit outside its button, and stay mounted
 * and hidden in the compact layout, so a control in them keeps its state.
 *
 * The first paint draws every label, since the width is known only once the
 * list is mounted.
 *
 * Left out: the touch press that Astryx's press controller paints; the static
 * drawing of a control passed as `endContent` or `indicator` to a pressable
 * step, which here must not be interactive.
 */

import {
  colorVars,
  durationVars,
  easeVars,
  fontWeightVars,
  radiusVars,
  spacingVars,
  textSizeVars,
  typeScaleVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import { interactionOverlayStyles } from "@astryxdesign/core/utils/interactionOverlay.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Schema from "effect/Schema";
import type * as Types from "effect/Types";
import * as Html from "effect/ui/html/Html";
import * as HtmlMount from "effect/ui/html/HtmlMount";
import * as KitButton from "effect/ui/kit/Button";
import * as Mount from "effect/ui/Mount";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";

import { Icon } from "./Icon.ts";
import { IconButton } from "./IconButton.ts";
import {
  classOf,
  elementOf,
  isRenderable,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { reducedMotionTransform } from "./reducedMotion.stylex";
import { Tooltip } from "./Tooltip.ts";
import { VisuallyHidden } from "./VisuallyHidden.ts";

export type StepperOrientation = "horizontal" | "vertical";
export type StepperDensity = "compact" | "balanced" | "spacious";
export type StepperIndicatorPosition = "separated" | "on-track";
export type StepperCollapsedVariant =
  | "withLabelAndControls"
  | "withLabel"
  | "hiddenLabel";
export type StepStatus = "accent" | "success" | "warning" | "error";
export type StepIndicatorPreset = "auto" | "number" | "none";

const REDUCED = "@media (prefers-reduced-motion: reduce)";
const FORCED_COLORS = "@media (forced-colors: active)";
const RTL = ':is([dir="rtl"] *)';

const BAR_WIDTH = spacingVars["--spacing-1"];
const INDICATOR_SIZE = spacingVars["--spacing-4"];
/** The indicator and the gap after it: how far text under a label indents. */
const INDICATOR_GUTTER = spacingVars["--spacing-6"];
/** A theme's gap between a connector and the indicator, held to a length that fits. */
const CONNECTOR_GAP = `max(0px, min(var(--step-connector-gap, 0px), ${spacingVars["--spacing-2"]}))`;

// Copied from Astryx 0.7.35 `Stepper/Stepper.tsx`.
const stepperStyles = stylex.create({
  root: {
    "--step-connector-gap": "inherit",
    display: "flex",
    width: "100%",
    listStyleType: "none",
    margin: 0,
    padding: 0,
  },
  horizontal: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacingVars["--spacing-1"],
  },
  vertical: {
    flexDirection: "column",
    gap: spacingVars["--spacing-1"],
  },
  onTrack: {
    gap: 0,
  },
  frame: {
    "--step-connector-gap": "0px",
    display: "flex",
    flexDirection: "column",
    gap: 0,
    width: "100%",
  },
  summary: {
    alignItems: "center",
    display: "flex",
    gap: spacingVars["--spacing-2"],
    justifyContent: "space-between",
    minWidth: 0,
  },
  summaryBody: {
    display: "flex",
    flexDirection: "column",
    flexGrow: 1,
    minWidth: 0,
    textAlign: "center",
  },
  // Astryx's `rtlStyles.mirror`.
  mirror: {
    transform: { default: null, [RTL]: "scaleX(-1)" },
  },
});

// Copied from Astryx 0.7.35 `Stepper/Step.tsx`. What the separated and
// on-track layouts, and a button and a plain step, style alike is one entry.
const styles = stylex.create({
  horizontalStep: {
    display: "flex",
    flexDirection: "column",
    alignItems: "stretch",
    flex: 1,
    minWidth: 0,
  },
  verticalSeparatedStep: {
    display: "flex",
    flexDirection: "row",
    alignItems: "stretch",
    position: "relative",
    gap: spacingVars["--spacing-0-5"],
  },
  verticalOnTrackStep: {
    display: "flex",
    flexDirection: "column",
    position: "relative",
  },
  verticalBody: {
    display: "flex",
    flexDirection: "column",
    flex: 1,
    minWidth: 0,
  },

  surfaceColumn: {
    boxSizing: "border-box",
    display: "flex",
    flexDirection: "column",
    alignItems: "stretch",
    width: "100%",
  },
  surfaceRow: {
    boxSizing: "border-box",
    display: "flex",
    flexDirection: "row",
    alignItems: "stretch",
    gap: spacingVars["--spacing-2"],
    width: "100%",
  },
  surfacePadding: (block: string, inline: string) => ({
    paddingBlock: block,
    paddingInline: inline,
  }),
  pressable: {
    textAlign: "start",
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    borderRadius: radiusVars["--radius-element"],
    transitionProperty: "background-color",
    transitionDuration: {
      default: durationVars["--duration-fast-min"],
      [REDUCED]: "0s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
  },

  labelRow: {
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    gap: spacingVars["--spacing-2"],
    minWidth: 0,
  },
  labelRowCentered: {
    justifyContent: "center",
    flexWrap: "wrap",
    gap: spacingVars["--spacing-1"],
  },
  label: {
    fontSize: typeScaleVars["--text-body-size"],
    lineHeight: typeScaleVars["--text-body-leading"],
    fontWeight: fontWeightVars["--font-weight-normal"],
    color: colorVars["--color-text-primary"],
    minWidth: 0,
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  optional: {
    fontSize: typeScaleVars["--text-body-size"],
    lineHeight: typeScaleVars["--text-body-leading"],
    color: colorVars["--color-text-secondary"],
  },
  description: {
    display: "block",
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: spacingVars["--spacing-4"],
    color: colorVars["--color-text-secondary"],
  },
  descriptionIndent: {
    paddingInlineStart: INDICATOR_GUTTER,
  },
  onTrackText: {
    display: "flex",
    flexDirection: "column",
    gap: spacingVars["--spacing-0-5"],
    minWidth: 0,
  },
  onTrackTextBeside: {
    flex: 1,
  },
  onTrackTextBelow: (gap: string) => ({
    marginBlockStart: gap,
    textAlign: "center",
  }),
  summary: {
    alignItems: "center",
    display: "flex",
    flexDirection: "column",
    gap: spacingVars["--spacing-0-5"],
    minWidth: 0,
  },

  content: (inline: string, gutter: string) => ({
    paddingBlockStart: spacingVars["--spacing-2"],
    paddingInlineStart: `calc(${inline} + ${gutter})`,
    paddingInlineEnd: inline,
  }),
  contentBesideRail: {
    position: "relative",
  },

  iconIndicator: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: INDICATOR_SIZE,
    height: INDICATOR_SIZE,
    flexShrink: 0,
  },
  numberIndicator: {
    display: "grid",
    outlineWidth: { default: null, [FORCED_COLORS]: "1px" },
    outlineStyle: { default: null, [FORCED_COLORS]: "solid" },
    outlineColor: { default: null, [FORCED_COLORS]: "CanvasText" },
    outlineOffset: { default: null, [FORCED_COLORS]: "-1px" },
    placeItems: "center",
    width: INDICATOR_SIZE,
    height: INDICATOR_SIZE,
    borderRadius: radiusVars["--radius-full"],
    fontSize: textSizeVars["--font-size-xs"],
    fontWeight: fontWeightVars["--font-weight-semibold"],
    flexShrink: 0,
    textAlign: "center",
  },
  check: {
    stroke: {
      default: colorVars["--color-background-surface"],
      [FORCED_COLORS]: "Canvas",
    },
  },
});

// Copied from Astryx 0.7.35 `Stepper/Step.tsx`: the track, whose fill is a
// `::before` scaled along it, and the on-track rail around an indicator.
const connectorStyles = stylex.create({
  track: {
    position: "relative",
    flexShrink: 0,
    backgroundColor: colorVars["--color-border"],
    "::before": {
      content: '""',
      position: "absolute",
      inset: 0,
      borderRadius: "inherit",
      backgroundColor: colorVars["--color-accent"],
      transitionProperty: "transform",
      transitionTimingFunction: "linear",
      transitionDuration: "0s",
    },
  },
  timing: (offset: string, share: string) => ({
    "::before": {
      transitionDuration: {
        default: `calc(${durationVars["--duration-medium"]} * ${share} * ${reducedMotionTransform.factor})`,
        [REDUCED]: "0s",
      },
      transitionDelay: {
        default: `calc(${durationVars["--duration-medium"]} * ${offset} * ${reducedMotionTransform.factor})`,
        [REDUCED]: "0s",
      },
    },
  }),
  verticalBar: {
    width: BAR_WIDTH,
    borderRadius: radiusVars["--radius-full"],
    alignSelf: "stretch",
  },
  horizontalBar: {
    width: "100%",
    height: BAR_WIDTH,
    borderRadius: radiusVars["--radius-full"],
    marginBlockEnd: spacingVars["--spacing-0-5"],
  },

  verticalRail: (blockPadding: string) => ({
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    alignSelf: "stretch",
    flexShrink: 0,
    width: INDICATOR_SIZE,
    // Cancels the surface's padding, so the line runs on from step to step.
    marginBlock: `calc(-1 * ${blockPadding})`,
  }),
  horizontalRail: {
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
  },
  verticalLead: (height: string) => ({ width: BAR_WIDTH, height }),
  verticalTrail: {
    width: BAR_WIDTH,
    flex: 1,
    minHeight: spacingVars["--spacing-2"],
  },
  horizontalSegment: {
    height: BAR_WIDTH,
    flex: 1,
    minWidth: spacingVars["--spacing-2"],
  },
  besideContent: (inline: string) => ({
    position: "absolute",
    insetBlock: 0,
    insetInlineStart: `calc(${inline} + (${INDICATOR_SIZE} - ${BAR_WIDTH}) / 2)`,
    width: BAR_WIDTH,
  }),
  verticalLeadGap: { clipPath: `inset(0 0 ${CONNECTOR_GAP} 0)` },
  verticalTrailGap: { clipPath: `inset(${CONNECTOR_GAP} 0 0 0)` },
  horizontalLeadGap: {
    clipPath: {
      default: `inset(0 ${CONNECTOR_GAP} 0 0)`,
      [RTL]: `inset(0 0 0 ${CONNECTOR_GAP})`,
    },
  },
  horizontalTrailGap: {
    clipPath: {
      default: `inset(0 0 0 ${CONNECTOR_GAP})`,
      [RTL]: `inset(0 ${CONNECTOR_GAP} 0 0)`,
    },
  },
  hidden: { visibility: "hidden" },
});

// Copied from Astryx 0.7.35 `Stepper/Step.tsx`.
const verticalFill = stylex.create({
  filled: {
    "::before": { transformOrigin: "center top", transform: "scaleY(1)" },
  },
  empty: {
    "::before": { transformOrigin: "center top", transform: "scaleY(0)" },
  },
});

// Copied from Astryx 0.7.35 `Stepper/Step.tsx`.
const horizontalFill = stylex.create({
  filled: {
    "::before": {
      transformOrigin: { default: "left center", [RTL]: "right center" },
      transform: "scaleX(1)",
    },
  },
  empty: {
    "::before": {
      transformOrigin: { default: "left center", [RTL]: "right center" },
      transform: "scaleX(0)",
    },
  },
});

type Progress = "completed" | "in-progress" | "not-started";

/** What an indicator's color says: its status, or how far the flow has come. */
type Tone = StepStatus | Progress | "disabled";

// Copied from Astryx 0.7.35 `Stepper/Step.tsx`.
const iconTones = stylex.create({
  completed: { color: colorVars["--color-accent"] },
  "in-progress": { color: colorVars["--color-accent"] },
  "not-started": { color: colorVars["--color-icon-secondary"] },
  disabled: { color: colorVars["--color-icon-disabled"], opacity: 0.5 },
  accent: { color: colorVars["--color-accent"] },
  success: { color: colorVars["--color-icon-success"] },
  warning: { color: colorVars["--color-icon-warning"] },
  error: { color: colorVars["--color-icon-error"] },
});

// Copied from Astryx 0.7.35 `Stepper/Step.tsx`.
const numberTones = stylex.create({
  completed: {
    backgroundColor: colorVars["--color-accent"],
    color: colorVars["--color-background-surface"],
  },
  "in-progress": {
    backgroundColor: colorVars["--color-accent"],
    color: colorVars["--color-background-surface"],
  },
  "not-started": {
    backgroundColor: colorVars["--color-background-muted"],
    color: colorVars["--color-text-secondary"],
  },
  disabled: {
    backgroundColor: colorVars["--color-background-muted"],
    color: colorVars["--color-text-disabled"],
    opacity: 0.5,
  },
  accent: {
    backgroundColor: colorVars["--color-accent"],
    color: colorVars["--color-on-accent"],
  },
  success: {
    backgroundColor: colorVars["--color-success"],
    color: colorVars["--color-on-success"],
  },
  warning: {
    backgroundColor: colorVars["--color-warning"],
    color: colorVars["--color-on-warning"],
  },
  error: {
    backgroundColor: colorVars["--color-error"],
    color: colorVars["--color-on-error"],
  },
});

// Copied from Astryx 0.7.35 `Stepper/Step.tsx`.
const labelTones = stylex.create({
  completed: {},
  "in-progress": { fontWeight: fontWeightVars["--font-weight-semibold"] },
  "not-started": { color: colorVars["--color-text-secondary"] },
  disabled: { color: colorVars["--color-text-disabled"] },
});

const DENSITY_SPACE = {
  compact: spacingVars["--spacing-1"],
  balanced: spacingVars["--spacing-2"],
  spacious: spacingVars["--spacing-3"],
} as const satisfies Record<StepperDensity, string>;

/** `accent` colors a step's own glyph and has none. */
const STATUS_GLYPH = {
  accent: undefined,
  success: "success",
  warning: "warning",
  error: "error",
} as const satisfies Record<StepStatus, string | undefined>;

const STATUS_TEXT = {
  accent: undefined,
  success: "completed",
  warning: "warning",
  error: "error",
} as const satisfies Record<StepStatus, string | undefined>;

/** The part of a node-to-node span one connector fills: from `offset`, for `share` of its time. */
interface Slice {
  readonly offset: string;
  readonly share: string;
}

/**
 * How the connectors of one span divide its time, in the order the line grows
 * through them, so they read as one line. The shares are Astryx's guess at
 * each connector's part of the length.
 */
const SLICES = {
  bar: { offset: "0", share: "1" },
  horizontalTrail: { offset: "0", share: "0.5" },
  horizontalLead: { offset: "0.5", share: "0.5" },
  verticalTrail: { offset: "0", share: "0.7" },
  verticalTrailAboveContent: { offset: "0", share: "0.175" },
  verticalBesideContent: { offset: "0.175", share: "0.525" },
  verticalLead: { offset: "0.7", share: "0.3" },
} as const satisfies Record<string, Slice>;

/** How a horizontal stepper collapses; both fields, as in Astryx. */
export interface StepperHorizontalOptions {
  /** The width each step needs, in pixels, before the stepper collapses; 112 by default. */
  readonly minimumStepWidth: number;
  /**
   * What a collapsed stepper draws under its track: the current step's label
   * between Previous and Next, which need `onStepPress`, by default; the
   * label alone; or nothing.
   */
  readonly collapsedVariant: StepperCollapsedVariant;
}

/** The props that draw the stepper, with Astryx's names and values. */
export interface StepperLookProps {
  /** The current step's index, from 0. */
  readonly activeStep: number;
  /** `horizontal` by default. */
  readonly orientation?: StepperOrientation | undefined;
  /** The list's accessible name, `Progress` by default. */
  readonly label?: string | undefined;
  /** The steps' padding, `balanced` by default. */
  readonly density?: StepperDensity | undefined;
  /**
   * `separated`, by default, draws each indicator beside its label;
   * `on-track` draws it on the connector, as a node.
   */
  readonly indicatorPosition?: StepperIndicatorPosition | undefined;
  readonly horizontalOptions?: StepperHorizontalOptions | undefined;
  /** StyleX styles merged after the stepper's own, for its layout. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export interface StepperProps<M> extends StepperLookProps {
  /** Names the instance under its parent; two steppers there each need one. */
  readonly key?: string | undefined;
  /**
   * The message for a press on a step, given its index. It makes each step a
   * button, and draws Previous and Next in the compact layout, which skip
   * disabled steps.
   */
  readonly onStepPress?: ((step: number) => M) | undefined;
}

export const StepperOmittedProps = {
  children: {
    rule: "react-runtime",
    reason: "`Step` elements; the steps are the third argument.",
  },
  onStepClick: { rule: "kit-owns-it", reason: "`onStepPress`, a message." },
} satisfies OmittedProps;

/** One step, with Astryx's names and values. Its index is its place in the array. */
export interface Step<M, R = never> {
  /** Keeps the step's content as steps are added or removed; its index by default. */
  readonly key?: string | undefined;
  /** One line, cut with an ellipsis where the step is narrower. */
  readonly label: string;
  readonly description?: string | undefined;
  /** Drawn under the label, such as a form; hidden, still mounted, in the compact layout. */
  readonly children?: View.Input<M, R>;
  /**
   * The step's outcome: the indicator's color, and with an `auto` indicator
   * its glyph, but on the current step.
   */
  readonly status?: StepStatus | undefined;
  /**
   * `auto`, by default, is a number until the step is reached, a ring on the
   * current one, then a check. Any other content, such as an `Icon`, draws as
   * given, hidden from assistive tech.
   */
  readonly indicator?: StepIndicatorPreset | View.Content<M, R> | undefined;
  readonly isDisabled?: boolean | undefined;
  /** Adds "Optional" after the label. */
  readonly isOptional?: boolean | undefined;
  /** Drawn after the label. With `onStepPress` it is inside the step's button. */
  readonly endContent?: View.Input<M, R>;
  /** The stepper's by default. */
  readonly density?: StepperDensity | undefined;
  /** StyleX styles merged after the step's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const StepOmittedProps = {
  step: { rule: "react-runtime", reason: "The step's place in the array." },
} satisfies OmittedProps;

const StepperMessage = UiSchema.TaggedEnum({
  Measured: { width: Schema.Number },
  LeftStep: { step: Schema.Number },
});

const MeasuredStepper = Html.component({
  name: "AstryxStepper",
  props: Schema.Struct({ activeStep: Schema.Number }),
  model: Schema.Struct({
    width: Schema.NullOr(Schema.Number),
    previousStep: Schema.Number,
  }),
  message: StepperMessage,
  restore: false,
}).make({
  init: ({ props }) => ({ width: null, previousStep: props.activeStep }),
  onPropsChange: ({ activeStep }, previous) =>
    activeStep === previous.activeStep
      ? undefined
      : StepperMessage.LeftStep({ step: previous.activeStep }),
  update: {
    Measured: ($, { width }) => $.evolve({ width: () => width }),
    LeftStep: ($, { step }) => $.evolve({ previousStep: step }),
  },
  parts: (p, model) => ({
    width: model.width,
    /** The span whose fill moves: only a single step forward animates. */
    movingSpan:
      p.props.activeStep === model.previousStep + 1
        ? model.previousStep
        : undefined,
    descriptionId: (step: number) => p.id("description", step),
    list: p.part("ol", (b) =>
      b.onMount(
        HtmlMount.Size().pipe(
          Mount.map(({ width }) => StepperMessage.Measured({ width })),
        ),
      ),
    ),
  }),
});

/** What every step of one stepper shares. */
interface Flow<M> {
  readonly activeStep: number;
  readonly lastStep: number;
  readonly movingSpan: number | undefined;
  readonly isVertical: boolean;
  readonly isOnTrack: boolean;
  readonly isCompact: boolean;
  readonly density: StepperDensity;
  readonly onStepPress: ((step: number) => M) | undefined;
  readonly descriptionId: (step: number) => string;
}

/** A step in its place, with what several of its parts read. */
interface PlacedStep<M, R> extends Step<M, R> {
  readonly index: number;
  readonly progress: Progress;
  readonly isDisabled: boolean;
  readonly hasIndicator: boolean;
  readonly statusText: string | undefined;
  readonly blockPadding: string;
  readonly inlinePadding: string;
}

const progressOf = (index: number, activeStep: number): Progress => {
  if (index === activeStep) return "in-progress";
  return index < activeStep ? "completed" : "not-started";
};

const inlinePaddingOf = (
  { isOnTrack, isVertical }: Pick<Flow<never>, "isOnTrack" | "isVertical">,
  density: StepperDensity,
) => {
  if (isOnTrack) return isVertical ? DENSITY_SPACE[density] : "0px";
  return DENSITY_SPACE[density === "spacious" ? "spacious" : "balanced"];
};

const placeStep = <M, R>(
  flow: Flow<M>,
  step: Step<M, R>,
  index: number,
): PlacedStep<M, R> => {
  const density = step.density ?? flow.density;
  const progress = progressOf(index, flow.activeStep);
  return {
    ...step,
    index,
    progress,
    isDisabled: step.isDisabled === true,
    hasIndicator: step.indicator !== "none",
    statusText:
      (step.status && STATUS_TEXT[step.status]) ??
      (progress === "completed" ? "completed" : undefined),
    blockPadding: DENSITY_SPACE[density],
    inlinePadding: inlinePaddingOf(flow, density),
  };
};

/** The theme attributes Astryx's `step`, `step-indicator` and `step-label` share. */
const stepState = <M, R>({ progress, status }: PlacedStep<M, R>) => ({
  progress,
  status,
  selected: progress === "in-progress" ? "selected" : undefined,
});

const disabledState = ({ isDisabled }: { readonly isDisabled: boolean }) => ({
  disabled: isDisabled ? "disabled" : undefined,
});

const progressGlyph = <M>(h: Html.H<M>, progress: Progress) => {
  const svg = h.svg.attrs({
    width: "16",
    height: "16",
    viewBox: "0 0 16 16",
    fill: "none",
  });
  return progress === "completed"
    ? svg.children(
        h.circle.attrs({ cx: "8", cy: "8", r: "8", fill: "currentColor" }),
        h.path.class(classOf(styles.check)).attrs({
          d: "M4.75 8.25 7 10.5l4.25-4.5",
          "stroke-width": "1.75",
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
        }),
      )
    : svg.children(
        h.circle.attrs({
          cx: "8",
          cy: "8",
          r: "7",
          stroke: "currentColor",
          "stroke-width": "2",
        }),
        h.circle.attrs({ cx: "8", cy: "8", r: "4", fill: "currentColor" }),
      );
};

const drawIndicator = <M, R>(h: Html.H<M>, step: PlacedStep<M, R>) => {
  const { indicator = "auto", progress, status, isDisabled } = step;
  const box = (
    shape: "icon" | "number",
    shownStatus: StepStatus | undefined,
    content: View.Input<M, R>,
  ) => {
    const tone: Tone = isDisabled ? "disabled" : (shownStatus ?? progress);
    return withStyleX(
      withThemeProps(elementOf(h, "div"), "step-indicator", {
        ...stepState(step),
        ...disabledState(step),
      }),
      shape === "icon"
        ? [styles.iconIndicator, iconTones[tone]]
        : [styles.numberIndicator, numberTones[tone]],
    )
      .attr("aria-hidden", "true")
      .children(content);
  };
  if (indicator === "none") return undefined;
  if (typeof indicator !== "string") return box("icon", status, indicator);
  if (indicator === "auto") {
    const glyph =
      progress !== "in-progress" && status !== undefined
        ? STATUS_GLYPH[status]
        : undefined;
    if (glyph !== undefined)
      return box(
        "icon",
        glyph,
        Icon(h, {
          icon: glyph,
          size: "sm",
          color: isDisabled ? "disabled" : glyph,
        }),
      );
    if (progress !== "not-started")
      return box("icon", undefined, progressGlyph(h, progress));
  }
  return box(
    "number",
    progress === "not-started" ? undefined : status,
    String(step.index + 1),
  );
};

const drawLabelRow = <M, R>(
  h: Html.H<M>,
  step: PlacedStep<M, R>,
  options: {
    readonly hasIndicator: boolean;
    readonly isCentered?: boolean | undefined;
  },
) =>
  withStyleX(elementOf(h, "div"), [
    styles.labelRow,
    options.isCentered === true && styles.labelRowCentered,
  ]).children(
    options.hasIndicator && drawIndicator(h, step),
    withStyleX(
      withThemeProps(elementOf(h, "span"), "step-label", {
        ...stepState(step),
        ...disabledState(step),
      }),
      [styles.label, labelTones[step.isDisabled ? "disabled" : step.progress]],
    ).children(step.label),
    step.statusText !== undefined &&
      VisuallyHidden(h).children(step.statusText),
    step.isOptional === true && [
      withStyleX(elementOf(h, "span"), styles.optional).children("•"),
      withStyleX(elementOf(h, "span"), styles.optional).children("Optional"),
    ],
    step.endContent,
  );

const drawDescription = <M, R>(
  h: Html.H<M>,
  { description, progress, status }: PlacedStep<M, R>,
  options: {
    readonly id?: string | undefined;
    readonly isIndented?: boolean | undefined;
  } = {},
) =>
  isRenderable(description) &&
  withStyleX(
    withThemeProps(elementOf(h, "span"), "step-description", {
      progress,
      status,
    }),
    [
      styles.description,
      options.isIndented === true && styles.descriptionIndent,
    ],
  )
    .attr("id", options.id)
    .children(description);

/** The step's label area: the kit's `Button` with `onStepPress`, else a plain box. */
const drawSurface = <M, R>(
  h: Html.H<M>,
  flow: Flow<M>,
  step: PlacedStep<M, R>,
  children: View.Children<M, R>,
) => {
  const { index, label, statusText, isDisabled } = step;
  const layout = [
    flow.isOnTrack && flow.isVertical
      ? styles.surfaceRow
      : styles.surfaceColumn,
    styles.surfacePadding(step.blockPadding, step.inlinePadding),
  ];
  if (flow.onStepPress === undefined || flow.isCompact)
    return withStyleX(elementOf(h, "div"), layout).children(children);
  const name = `Go to step ${String(index + 1)}: ${label}`;
  return KitButton.Button(h, {
    element: withStyleX(elementOf(h, "button"), [
      styles.pressable,
      interactionOverlayStyles.backgroundColor,
      focusOutlineStyles.focusVisible,
      layout,
    ])
      .attr(
        "aria-label",
        statusText === undefined ? name : `${name}, ${statusText}`,
      )
      .attr(
        "aria-describedby",
        isRenderable(step.description) ? flow.descriptionId(index) : undefined,
      )
      .children(children),
    props: { disabled: isDisabled, focusableWhenDisabled: true },
    onPress: flow.onStepPress(index),
  });
};

/** One piece of the track. `span` counts the gaps between steps, from 0. */
const drawConnector = <M>(
  h: Html.H<M>,
  flow: Flow<M>,
  options: {
    readonly name: "step-bar" | "step-connector";
    readonly isDisabled?: boolean | undefined;
    readonly span: number;
    readonly slice: Slice;
    readonly xstyle: stylex.StyleXArray<unknown>;
  },
) => {
  const { span, slice } = options;
  const fill = flow.isVertical ? verticalFill : horizontalFill;
  return withStyleX(
    withThemeProps(
      elementOf(h, "div"),
      options.name,
      disabledState({ isDisabled: options.isDisabled === true }),
    ),
    [
      connectorStyles.track,
      options.xstyle,
      span < flow.activeStep ? fill.filled : fill.empty,
      span === flow.movingSpan &&
        connectorStyles.timing(slice.offset, slice.share),
    ],
  ).attr("aria-hidden", "true");
};

const drawContent = <M, R>(
  h: Html.H<M>,
  flow: Flow<M>,
  step: PlacedStep<M, R>,
) => {
  if (!isRenderable(step.children)) return undefined;
  const hasGutter = flow.isOnTrack ? flow.isVertical : step.hasIndicator;
  // Keyed, so it keeps its state as the surface before it changes its tag.
  return withStyleX(
    elementOf(h, "div"),
    styles.content(step.inlinePadding, hasGutter ? INDICATOR_GUTTER : "0px"),
  )
    .key("content")
    .attr("hidden", flow.isCompact ? "" : undefined)
    .children(step.children);
};

const drawSeparated = <M, R>(
  h: Html.H<M>,
  flow: Flow<M>,
  step: PlacedStep<M, R>,
): View.Input<M, R> => {
  const bar = drawConnector(h, flow, {
    name: "step-bar",
    isDisabled: step.isDisabled,
    span: step.index - 1,
    slice: SLICES.bar,
    xstyle: flow.isVertical
      ? connectorStyles.verticalBar
      : connectorStyles.horizontalBar,
  });
  const surface =
    !flow.isCompact &&
    drawSurface(h, flow, step, [
      drawLabelRow(h, step, { hasIndicator: true }),
      drawDescription(h, step, {
        id: flow.descriptionId(step.index),
        isIndented: step.hasIndicator,
      }),
    ]);
  const content = drawContent(h, flow, step);
  return flow.isVertical
    ? [
        bar,
        withStyleX(elementOf(h, "div"), styles.verticalBody).children(
          surface,
          content,
        ),
      ]
    : [bar, surface, content];
};

const drawOnTrack = <M, R>(
  h: Html.H<M>,
  flow: Flow<M>,
  step: PlacedStep<M, R>,
): View.Input<M, R> => {
  const { isVertical } = flow;
  const { index, hasIndicator, blockPadding, inlinePadding } = step;
  const content = drawContent(h, flow, step);
  const isLast = index === flow.lastStep && connectorStyles.hidden;
  const lead = drawConnector(h, flow, {
    name: "step-connector",
    span: index - 1,
    slice: isVertical ? SLICES.verticalLead : SLICES.horizontalLead,
    xstyle: [
      isVertical
        ? connectorStyles.verticalLead(blockPadding)
        : connectorStyles.horizontalSegment,
      hasIndicator &&
        (isVertical
          ? connectorStyles.verticalLeadGap
          : connectorStyles.horizontalLeadGap),
      index === 0 && connectorStyles.hidden,
    ],
  });
  const verticalTrail =
    content === undefined
      ? SLICES.verticalTrail
      : SLICES.verticalTrailAboveContent;
  const trail = drawConnector(h, flow, {
    name: "step-connector",
    span: index,
    slice: isVertical ? verticalTrail : SLICES.horizontalTrail,
    xstyle: [
      isVertical
        ? connectorStyles.verticalTrail
        : connectorStyles.horizontalSegment,
      hasIndicator &&
        (isVertical
          ? connectorStyles.verticalTrailGap
          : connectorStyles.horizontalTrailGap),
      isLast,
    ],
  });
  const surface = drawSurface(h, flow, step, [
    withStyleX(
      elementOf(h, "div"),
      isVertical
        ? connectorStyles.verticalRail(blockPadding)
        : connectorStyles.horizontalRail,
    ).children(lead, drawIndicator(h, step), trail),
    !flow.isCompact &&
      withStyleX(elementOf(h, "div"), [
        styles.onTrackText,
        isVertical
          ? styles.onTrackTextBeside
          : styles.onTrackTextBelow(blockPadding),
      ]).children(
        drawLabelRow(h, step, {
          hasIndicator: false,
          isCentered: !isVertical,
        }),
        drawDescription(h, step, { id: flow.descriptionId(index) }),
      ),
  ]);
  if (!isVertical || content === undefined) return [surface, content];
  return [
    surface,
    withStyleX(elementOf(h, "div"), styles.contentBesideRail)
      .key("content")
      .children(
        drawConnector(h, flow, {
          name: "step-connector",
          span: index,
          slice: SLICES.verticalBesideContent,
          xstyle: [connectorStyles.besideContent(inlinePadding), isLast],
        }),
        content,
      ),
  ];
};

const rootStyleOf = ({ isVertical, isOnTrack }: Flow<unknown>) => {
  if (!isVertical) return styles.horizontalStep;
  return isOnTrack ? styles.verticalOnTrackStep : styles.verticalSeparatedStep;
};

const drawStep = <M, R>(
  h: Html.H<M>,
  flow: Flow<M>,
  step: PlacedStep<M, R>,
) => {
  const { index, progress, isDisabled, statusText } = step;
  return withStyleX(
    withThemeProps(elementOf(h, "li"), "step", stepState(step)),
    [rootStyleOf(flow), step.xstyle],
  )
    .key(step.key ?? String(index))
    .attr("aria-current", progress === "in-progress" ? "step" : undefined)
    .children(
      flow.isCompact && [
        VisuallyHidden(h).children(step.label),
        statusText !== undefined && VisuallyHidden(h).children(statusText),
        isDisabled && VisuallyHidden(h).children("unavailable"),
      ],
      flow.isOnTrack
        ? drawOnTrack(h, flow, step)
        : drawSeparated(h, flow, step),
    );
};

/** The current step's label under a compact track, with Previous and Next beside it. */
const drawSummary = <M, R>(
  h: Html.H<M>,
  flow: Flow<M>,
  steps: readonly PlacedStep<M, R>[],
  hasControls: boolean,
) => {
  const { activeStep, onStepPress } = flow;
  const isEnabled = ({ isDisabled }: PlacedStep<M, R>) => !isDisabled;
  const control = (
    label: string,
    icon: "chevronLeft" | "chevronRight",
    target: PlacedStep<M, R> | undefined,
  ) =>
    hasControls &&
    onStepPress !== undefined &&
    Tooltip(h, {
      key: `stepper-${icon}`,
      content: label,
      props: { disabled: target === undefined },
      view: ({ trigger }) =>
        IconButton(h, {
          label,
          variant: "ghost",
          tooltip: trigger,
          icon: Icon(h, { icon, size: "sm", xstyle: stepperStyles.mirror }),
          props: {
            disabled: target === undefined,
            focusableWhenDisabled: true,
          },
          onPress: target && onStepPress(target.index),
        }),
    });
  const active = steps[activeStep];
  return withStyleX(
    withThemeProps(elementOf(h, "div"), "stepper-summary", {}),
    stepperStyles.summary,
  ).children(
    control(
      "Previous step",
      "chevronLeft",
      steps.slice(0, Math.max(0, activeStep)).findLast(isEnabled),
    ),
    // The list above already says it to assistive tech.
    withStyleX(elementOf(h, "div"), stepperStyles.summaryBody)
      .attr("aria-hidden", "true")
      .children(
        active !== undefined &&
          withStyleX(
            withThemeProps(elementOf(h, "div"), "step", stepState(active)),
            styles.summary,
          ).children(
            drawLabelRow(h, active, { hasIndicator: !flow.isOnTrack }),
            drawDescription(h, active),
          ),
      ),
    control(
      "Next step",
      "chevronRight",
      steps.slice(activeStep + 1).find(isEnabled),
    ),
  );
};

/** The progress through `steps`, an ordered list with the current one marked. */
export const Stepper = <M, R = never>(
  h: Html.H<M>,
  props: StepperProps<M>,
  steps: readonly Step<M, R>[],
): View.Child<M, Types.NoInfer<R>> => {
  const { activeStep, orientation = "horizontal" } = props;
  const { indicatorPosition = "separated", density = "balanced" } = props;
  const { minimumStepWidth, collapsedVariant } = props.horizontalOptions ?? {
    minimumStepWidth: 112,
    collapsedVariant: "withLabelAndControls",
  };
  const isVertical = orientation === "vertical";
  const isOnTrack = indicatorPosition === "on-track";
  return MeasuredStepper(h, {
    key: props.key,
    props: { activeStep },
    view: ({ width, movingSpan, descriptionId, list }) => {
      const flow: Flow<M> = {
        activeStep,
        lastStep: steps.length - 1,
        movingSpan,
        isVertical,
        isOnTrack,
        isCompact:
          !isVertical &&
          width !== null &&
          width > 0 &&
          width / steps.length < minimumStepWidth,
        density,
        onStepPress: props.onStepPress,
        descriptionId,
      };
      const placed = steps.map((step, index) => placeStep(flow, step, index));
      const base = elementOf(h, "ol");
      const root = withStyleX(
        withThemeProps(isVertical ? base : list(base), "stepper", {
          orientation,
          indicatorPosition,
        }),
        [
          stepperStyles.root,
          stepperStyles[orientation],
          isOnTrack && stepperStyles.onTrack,
          isVertical && props.xstyle,
        ],
      )
        .attr("aria-label", props.label ?? "Progress")
        .children(placed.map((step) => drawStep(h, flow, step)));
      if (isVertical) return root;
      return withStyleX(
        withThemeProps(elementOf(h, "div"), "stepper-frame", {}),
        [stepperStyles.frame, props.xstyle],
      ).children(
        root,
        flow.isCompact &&
          collapsedVariant !== "hiddenLabel" &&
          drawSummary(
            h,
            flow,
            placed,
            collapsedVariant === "withLabelAndControls",
          ),
      );
    },
  });
};
