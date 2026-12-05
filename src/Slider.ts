// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Slider`, ported from Astryx 0.7.19 `Slider/Slider.tsx` to an
 * Effect UI view function over the kit's `Slider` and `Field`. The field
 * around it, its label, description and message box, is `field.ts`'s, with
 * the message box detached, as Astryx's slider draws it.
 *
 * The behavior props, `key`, `props`, `onEmit` and `error`, are the kit's,
 * as `effect/ui/kit/Slider` and `effect/ui/kit/Field` document them: the
 * value, `min`, `max`, `step`, `orientation`, `minStepsBetweenValues`,
 * `disabled` and `invalid`. A number draws one thumb; a pair draws a range
 * with two, named "Minimum value" and "Maximum value" under the label. The
 * slider emits the kit's `Moved` for each value and `Committed` once a drag
 * or a key press ends.
 *
 * Each thumb holds the kit's visually hidden range input, which takes focus,
 * the keys and the form value. The thumb's travel is inset by half a thumb
 * at each end, as Astryx's is: the control's inline padding, which the kit
 * measures the pointer inside, and the box the thumbs and the fill sit in.
 *
 * The value tooltip is drawn on the thumb itself, shown while the pointer is
 * over the thumb or its input has focus, which a drag gives it; it is hidden
 * from assistive technology, which hears `aria-valuetext`.
 *
 * Left out: a disabled thumb is natively `disabled`, as the kit makes it, so
 * it leaves the tab order, where Astryx keeps it focusable; UISlider's touch
 * tracking, its larger touch targets, coast and tap-to-set; the tooltip's
 * entrance animation.
 */

import {
  colorVars,
  durationVars,
  easeVars,
  radiusVars,
  spacingVars,
  typeScaleVars,
  typographyVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import type * as Field from "effect/ui/kit/Field";
import * as KitSlider from "effect/ui/kit/Slider";
import type * as View from "effect/ui/View";

import {
  type FieldLookProps,
  type FieldLookStatusType,
  type FieldStatusType,
  TextField,
} from "./field.ts";
import {
  elementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { visuallyHiddenStyles } from "./visuallyHidden.ts";

export type SliderOrientation = "horizontal" | "vertical";
export type SliderValueDisplay = "tooltip" | "text" | "none";
export type SliderStatusType = FieldStatusType;
export type SliderLookStatusType = FieldLookStatusType;

export interface SliderMark {
  readonly value: number;
  readonly label?: string | undefined;
}

const THUMB_SIZE = 20;
const TRACK_SIZE = 4;
const INSET = `${String(THUMB_SIZE / 2)}px`;
// How far below the control's middle a horizontal mark label starts: 4px
// under the thumb's lower edge.
const MARK_LABEL_OFFSET = THUMB_SIZE / 2 + 4;
// The horizontal track's block size under a touch pointer (WCAG 2.5.8 AA).
const TOUCH_TRACK_MIN_BLOCK = 24;
const COARSE = "@media (pointer: coarse)";
const NOT_DISABLED_HOVER = ":hover:where(:not(:has(input:disabled)))";

const THUMB = "--slider-thumb-position";
const FILL_START = "--slider-indicator-start";
const FILL_SIZE = "--slider-indicator-size";

// Copied from Astryx 0.7.19 `Slider/Slider.tsx`. The control's padding and
// the travel box inset the thumbs' travel by half a thumb, where Astryx
// computes it in container units; the thumbs and the fill sit at the kit's
// percentages of that box.
const styles = stylex.create({
  sliderRow: {
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-2"],
  },
  sliderRowMarkLabels: {
    paddingBlockEnd: {
      default: `calc(${String(MARK_LABEL_OFFSET - THUMB_SIZE / 2)}px + ${typeScaleVars["--text-supporting-size"]} * ${typeScaleVars["--text-supporting-leading"]})`,
      [COARSE]: `calc(${String(MARK_LABEL_OFFSET - TOUCH_TRACK_MIN_BLOCK / 2)}px + ${typeScaleVars["--text-supporting-size"]} * ${typeScaleVars["--text-supporting-leading"]})`,
    },
  },
  control: {
    boxSizing: "border-box",
    position: "relative",
    display: "flex",
    alignItems: "center",
    flexGrow: 1,
    // The kit drags by pointer events, which a touch pan would take.
    touchAction: "none",
    WebkitUserSelect: "none",
    userSelect: "none",
    isolation: "isolate",
  },
  controlHorizontal: {
    height: THUMB_SIZE,
    minBlockSize: {
      default: null,
      [COARSE]: `${String(TOUCH_TRACK_MIN_BLOCK)}px`,
    },
    width: "100%",
    paddingInline: INSET,
    cursor: "pointer",
  },
  controlVertical: {
    width: THUMB_SIZE,
    height: 160,
    minInlineSize: { default: null, [COARSE]: "24px" },
    paddingBlock: INSET,
    flexDirection: "column",
    justifyContent: "center",
    cursor: "pointer",
  },
  controlDisabled: {
    opacity: 0.5,
    cursor: "default",
  },
  track: {
    position: "absolute",
    backgroundColor: colorVars["--color-track"],
    borderRadius: radiusVars["--radius-full"],
  },
  trackHorizontal: {
    insetInlineStart: 0,
    insetInlineEnd: 0,
    height: TRACK_SIZE,
    top: "50%",
    transform: "translateY(-50%)",
  },
  trackVertical: {
    top: 0,
    bottom: 0,
    width: TRACK_SIZE,
    left: "50%",
    transform: "translateX(-50%)",
  },
  // The thumbs' travel: the control less half a thumb at each end.
  travel: {
    position: "absolute",
  },
  travelHorizontal: {
    top: 0,
    bottom: 0,
    insetInlineStart: INSET,
    insetInlineEnd: INSET,
  },
  travelVertical: {
    left: 0,
    right: 0,
    top: INSET,
    bottom: INSET,
  },
  fill: {
    position: "absolute",
    backgroundColor: colorVars["--color-accent"],
    borderRadius: radiusVars["--radius-full"],
    pointerEvents: "none",
  },
  fillHorizontal: {
    height: TRACK_SIZE,
    top: "50%",
    transform: "translateY(-50%)",
    left: `var(${FILL_START})`,
    width: `var(${FILL_SIZE})`,
  },
  // A single slider's fill starts at the track's start, half a thumb
  // before the travel, under the thumb at `min`.
  fillSingleHorizontal: {
    left: {
      default: `calc(var(${FILL_START}) - ${INSET})`,
      ":dir(rtl)": `var(${FILL_START})`,
    },
    width: `calc(var(${FILL_SIZE}) + ${INSET})`,
  },
  fillVertical: {
    width: TRACK_SIZE,
    left: "50%",
    transform: "translateX(-50%)",
    bottom: `var(${FILL_START})`,
    height: `var(${FILL_SIZE})`,
  },
  fillSingleVertical: {
    bottom: `calc(var(${FILL_START}) - ${INSET})`,
    height: `calc(var(${FILL_SIZE}) + ${INSET})`,
  },
  thumb: {
    position: "absolute",
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: radiusVars["--radius-full"],
    backgroundColor: colorVars["--color-accent"],
    transitionProperty: "background-color, box-shadow",
    transitionDuration: {
      default: durationVars["--duration-fast"],
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
    cursor: "grab",
    zIndex: 1,
  },
  thumbHorizontal: {
    top: `calc(50% - ${INSET})`,
    left: `var(${THUMB})`,
    translate: "-50% 0",
  },
  thumbVertical: {
    left: `calc(50% - ${INSET})`,
    bottom: `var(${THUMB})`,
    translate: "0 50%",
  },
  thumbHover: {
    backgroundColor: {
      default: colorVars["--color-accent"],
      [NOT_DISABLED_HOVER]: {
        "@media (hover: hover)": `color-mix(in srgb, ${colorVars["--color-accent"]}, ${colorVars["--color-tint-hover"]} 15%)`,
      },
    },
  },
  thumbPressed: {
    backgroundImage: `linear-gradient(${colorVars["--color-overlay-pressed"]}, ${colorVars["--color-overlay-pressed"]})`,
  },
  thumbDisabled: {
    backgroundColor: colorVars["--color-background-muted"],
    cursor: "default",
  },
  textValue: {
    display: "inline-block",
    textAlign: "end",
    fontFamily: typographyVars["--font-family-body"],
    fontSize: typeScaleVars["--text-label-size"],
    lineHeight: typeScaleVars["--text-label-leading"],
    color: colorVars["--color-text-primary"],
    whiteSpace: "nowrap",
    flexShrink: 0,
  },
  textValueReserve: (minInlineSize: string) => ({ minInlineSize }),
  marks: {
    position: "absolute",
    pointerEvents: "none",
  },
  marksHorizontal: {
    insetInlineStart: INSET,
    insetInlineEnd: INSET,
    top: "50%",
  },
  marksVertical: {
    top: INSET,
    bottom: INSET,
    left: "50%",
  },
  mark: {
    position: "absolute",
    backgroundColor: colorVars["--color-track"],
    borderRadius: radiusVars["--radius-full"],
  },
  markFilled: {
    backgroundColor: colorVars["--color-accent"],
  },
  markHorizontal: {
    width: 2,
    height: 8,
    transform: {
      default: "translate(-50%, -50%)",
      ':is([dir="rtl"] *)': "translate(50%, -50%)",
    },
  },
  markVertical: {
    height: 2,
    width: 8,
    transform: "translate(-50%, 50%)",
  },
  markLabel: {
    position: "absolute",
    fontFamily: typographyVars["--font-family-body"],
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    color: colorVars["--color-text-secondary"],
    whiteSpace: "nowrap",
  },
  markLabelHorizontal: {
    transform: {
      default: "translateX(-50%)",
      ':is([dir="rtl"] *)': "translateX(50%)",
    },
    top: MARK_LABEL_OFFSET,
  },
  markLabelVertical: {
    transform: "translateY(50%)",
    insetInlineStart: THUMB_SIZE / 2 + 4,
  },
});

// The value tooltip's surface, copied from Astryx 0.7.19
// `Tooltip/useTooltip.tsx`, placed as Astryx's `above` and `start`
// placements place it, a spacing step from the thumb. A zero-size flex box
// at the thumb's edge centers the surface by layout, as anchor positioning
// places Astryx's, so it lands on whole pixels.
const tooltipStyles = stylex.create({
  anchor: {
    position: "absolute",
    display: { default: "none", ":is(:hover > *)": "flex" },
    justifyContent: "center",
    alignItems: "center",
    pointerEvents: "none",
  },
  above: {
    bottom: `calc(100% + ${spacingVars["--spacing-1"]})`,
    left: "50%",
    width: 0,
  },
  start: {
    insetInlineEnd: `calc(100% + ${spacingVars["--spacing-1"]})`,
    top: "50%",
    height: 0,
  },
  shown: {
    display: "flex",
  },
  bubble: {
    whiteSpace: "nowrap",
    backgroundColor: colorVars["--color-background-inverted"],
    color: colorVars["--color-background-surface"],
    borderRadius: radiusVars["--radius-container"],
    fontFamily: typographyVars["--font-family-body"],
    fontSize: typeScaleVars["--text-body-size"],
    lineHeight: typeScaleVars["--text-body-leading"],
    paddingBlock: spacingVars["--spacing-1"],
    paddingInline: spacingVars["--spacing-2"],
  },
});

/** The props that draw the slider, with Astryx's names and values. */
export interface SliderLookProps extends Omit<FieldLookProps, "statusVariant"> {
  /** Formats the value for the tooltip, the text and `aria-valuetext`. */
  readonly formatValue?: ((value: number) => string) | undefined;
  /** `tooltip`, the default, shows the value over the thumb; `text` beside the track. */
  readonly valueDisplay?: SliderValueDisplay | undefined;
  /** Ticks on the track, each with an optional label. */
  readonly marks?: readonly SliderMark[] | undefined;
  /** Each thumb input's native `name`. */
  readonly htmlName?: string | undefined;
}

/** A single value, or a range's two ends. */
export type SliderValue = number | readonly [number, number];

/** The kit's `Slider` and `Field` options, and the text of `Field`'s error. */
export interface SliderBehaviorProps<M> extends Pick<
  View.Child.Options<never, KitSlider.SliderEvents, M>,
  "key" | "onEmit"
> {
  /** The kit's `SliderProps` with Astryx's value shape, and `Field`'s `invalid`. */
  readonly props: Omit<KitSlider.SliderProps, "value"> & {
    readonly value: SliderValue;
  } & Pick<Field.FieldProps, "invalid">;
  /** The kit's error part while `props.invalid`; "Invalid value", hidden, when left out. */
  readonly error?: string | undefined;
}

export type SliderProps<M> = SliderLookProps & SliderBehaviorProps<M>;

export const SliderOmittedProps = {
  value: { rule: "kit-owns-it", reason: "The kit's `props.value`." },
  onChange: { rule: "kit-owns-it", reason: "The kit's `Moved` event." },
  onChangeEnd: { rule: "kit-owns-it", reason: "The kit's `Committed` event." },
  min: { rule: "kit-owns-it", reason: "The kit's `props.min`." },
  max: { rule: "kit-owns-it", reason: "The kit's `props.max`." },
  step: { rule: "kit-owns-it", reason: "The kit's `props.step`." },
  orientation: {
    rule: "kit-owns-it",
    reason: "The kit's `props.orientation`.",
  },
  minStepsBetweenThumbs: {
    rule: "kit-owns-it",
    reason: "The kit's `props.minStepsBetweenValues`.",
  },
  isDisabled: {
    rule: "kit-owns-it",
    reason: "The kit's `Slider`'s and `Field`'s `props.disabled`.",
  },
  disabledMessage: {
    rule: "out-of-scope",
    reason: "A tooltip on the slider, which no caller in the app shows.",
  },
  labelTooltip: {
    rule: "out-of-scope",
    reason: "A tooltip beside the label, which no caller in the app shows.",
  },
  containerClassName: {
    rule: "kit-owns-it",
    reason: "`containerXstyle` takes StyleX styles.",
  },
  containerStyle: {
    rule: "kit-owns-it",
    reason: "`containerXstyle` takes StyleX styles.",
  },
  controlClassName: {
    rule: "kit-owns-it",
    reason: "`controlXstyle` takes StyleX styles.",
  },
  controlStyle: {
    rule: "kit-owns-it",
    reason: "`controlXstyle` takes StyleX styles.",
  },
} satisfies OmittedProps;

const THUMB_NAMES = ["Minimum value", "Maximum value"] as const;

const percentOf = (value: number, min: number, max: number) =>
  max === min ? 0 : ((value - min) / (max - min)) * 100;

// Astryx's floor for the text display: one ch per character of the longest
// text a step shows, plus one, so the track keeps one length.
const longestText = (
  format: (value: number) => string,
  min: number,
  max: number,
  step: number,
) => {
  const count = step > 0 ? Math.floor((max - min) / step) : 0;
  const shown =
    count <= 200
      ? Array.from({ length: count + 1 }, (_, i) => min + i * step)
      : [min, min + step, max - step];
  return Math.max(
    format(max).length,
    ...shown.map((value) => format(Math.min(Math.max(value, min), max)).length),
  );
};

/**
 * A labelled slider with Astryx's look, over the kit's `Slider`. Draws the
 * label, the description when there is one, the track with a thumb per
 * value, and the message box below; the kit keeps the thumb being dragged
 * and the focused one, so a view that draws several gives each a `key`.
 */
export const Slider = <M>(h: Html.H<M>, props: SliderProps<M>) => {
  const { value, invalid: _invalid, ...kitProps } = props.props;
  const isRange = typeof value !== "number";
  const values: readonly number[] = isRange ? value : [value];
  const min = kitProps.min ?? 0;
  const max = kitProps.max ?? 100;
  const step = kitProps.step ?? 1;
  const isHorizontal = kitProps.orientation !== "vertical";
  const orientation = isHorizontal ? "horizontal" : "vertical";
  const valueDisplay = props.valueDisplay ?? "tooltip";
  const format = props.formatValue ?? String;
  const marks = props.marks ?? [];
  const isRequired = props.isRequired === true && props.isOptional !== true;
  const labelId = h.id("slider-label", props.label);
  const requiredId = h.id("slider-required", props.label);
  return TextField(h, {
    id: "slider",
    key: props.key,
    look: { ...props, statusVariant: "detached" },
    props: props.props,
    error: props.error,
    // A range is a group of two thumbs that the label names; a single
    // thumb's input is the field's control, which the label points at.
    label: isRange ? elementOf(h, "div").attr("id", labelId) : undefined,
    control: ({ control, member, isDisabled, describedBy }) =>
      KitSlider.Slider(h, {
        props: {
          ...kitProps,
          value: isRange ? [...value] : value,
          disabled: isDisabled,
        },
        onEmit: props.onEmit,
        view: (slider) => {
          const shownMarks = marks.map((mark) => {
            const at = `${String(Number(percentOf(mark.value, min, max).toFixed(3)))}%`;
            const position = isHorizontal
              ? { insetInlineStart: at }
              : { bottom: at };
            const isFilled = isRange
              ? mark.value >= slider.values[0] && mark.value <= slider.values[1]
              : mark.value <= slider.values[0];
            return elementOf(h, "div").children(
              withStyleX(
                elementOf(h, "div"),
                [
                  styles.mark,
                  isHorizontal ? styles.markHorizontal : styles.markVertical,
                  isFilled && styles.markFilled,
                ],
                position,
              ).attr("data-mark-value", String(mark.value)),
              mark.label !== undefined &&
                mark.label !== "" &&
                withStyleX(
                  elementOf(h, "span"),
                  [
                    styles.markLabel,
                    isHorizontal
                      ? styles.markLabelHorizontal
                      : styles.markLabelVertical,
                  ],
                  position,
                ).children(mark.label),
            );
          });
          const thumbs = values.map((_, index) => {
            const isActive = slider.activeThumbIndex === index;
            const shown = slider.values[index] ?? 0;
            const input = (isRange ? member(h.input) : control(h.input))
              .attr("aria-label", isRange ? THUMB_NAMES[index] : undefined)
              .attr("aria-valuetext", props.formatValue?.(shown))
              .attr(
                "aria-describedby",
                [describedBy, isRequired ? requiredId : undefined]
                  .filter((id) => id !== undefined)
                  .join(" ") || undefined,
              )
              .attr("name", props.htmlName);
            const element = withStyleX(
              withThemeProps(elementOf(h, "div"), "slider-thumb", {
                orientation,
                disabled: isDisabled ? "disabled" : undefined,
              }),
              [
                styles.thumb,
                isHorizontal ? styles.thumbHorizontal : styles.thumbVertical,
                !isDisabled && styles.thumbHover,
                !isDisabled &&
                  slider.dragging &&
                  isActive &&
                  styles.thumbPressed,
                focusOutlineStyles.focusWithin,
                isDisabled && styles.thumbDisabled,
              ],
            );
            return slider
              .thumb({ element, input, index: isRange ? index : undefined })
              .children(
                valueDisplay === "tooltip" &&
                  withStyleX(elementOf(h, "span"), [
                    tooltipStyles.anchor,
                    isHorizontal ? tooltipStyles.above : tooltipStyles.start,
                    isActive && tooltipStyles.shown,
                  ])
                    .attr("aria-hidden", "true")
                    .children(
                      withStyleX(
                        elementOf(h, "span"),
                        tooltipStyles.bubble,
                      ).children(format(shown)),
                    ),
              );
          });
          const reserve = "0".repeat(longestText(format, min, max, step));
          return slider
            .root(
              withStyleX(
                withThemeProps(elementOf(h, "div"), "slider", {
                  orientation,
                  disabled: isDisabled ? "disabled" : undefined,
                }),
                [
                  styles.sliderRow,
                  isHorizontal &&
                    marks.some((mark) => (mark.label ?? "") !== "") &&
                    styles.sliderRowMarkLabels,
                ],
              ).attr("aria-labelledby", isRange ? labelId : undefined),
            )
            .children(
              slider
                .control(
                  withStyleX(
                    withThemeProps(elementOf(h, "div"), "slider-control", {
                      orientation,
                      disabled: isDisabled ? "disabled" : undefined,
                    }),
                    [
                      styles.control,
                      isHorizontal
                        ? styles.controlHorizontal
                        : styles.controlVertical,
                      isDisabled && styles.controlDisabled,
                      props.controlXstyle,
                    ],
                  ),
                )
                .children(
                  slider.track(
                    withStyleX(
                      withThemeProps(elementOf(h, "div"), "slider-track", {
                        orientation,
                      }),
                      [
                        styles.track,
                        isHorizontal
                          ? styles.trackHorizontal
                          : styles.trackVertical,
                      ],
                    ).attr("aria-hidden", "true"),
                  ),
                  marks.length > 0 &&
                    withStyleX(elementOf(h, "div"), [
                      styles.marks,
                      isHorizontal
                        ? styles.marksHorizontal
                        : styles.marksVertical,
                    ])
                      .attr("aria-hidden", "true")
                      .children(...shownMarks),
                  withStyleX(elementOf(h, "div"), [
                    styles.travel,
                    isHorizontal
                      ? styles.travelHorizontal
                      : styles.travelVertical,
                  ]).children(
                    slider.indicator(
                      withStyleX(elementOf(h, "div"), [
                        styles.fill,
                        isHorizontal
                          ? [
                              styles.fillHorizontal,
                              !isRange && styles.fillSingleHorizontal,
                            ]
                          : [
                              styles.fillVertical,
                              !isRange && styles.fillSingleVertical,
                            ],
                      ]).attr("aria-hidden", "true"),
                    ),
                    ...thumbs,
                  ),
                ),
              valueDisplay === "text" &&
                slider
                  .value(
                    withStyleX(elementOf(h, "output"), [
                      styles.textValue,
                      styles.textValueReserve(
                        `${String(
                          (isRange ? `${reserve} – ${reserve}` : reserve)
                            .length + 1,
                        )}ch`,
                      ),
                    ]),
                  )
                  .children(
                    isRange
                      ? `${format(slider.values[0])} – ${format(slider.values[1])}`
                      : format(slider.values[0]),
                  ),
              isRequired &&
                withStyleX(
                  elementOf(h, "span"),
                  visuallyHiddenStyles.visuallyHidden,
                )
                  .attr("id", requiredId)
                  .children("Required"),
            );
        },
      }),
  });
};
