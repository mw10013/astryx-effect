// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `DateRangeInput`, its pointer field ported from Astryx 0.7.23
 * `DateRangeInput/DateRangeInput.tsx` and drawn on the kit's `Popover` and
 * `RangeCalendar`: a button showing the range, the presets and the
 * calendar in a popover below the field, drawn by `Calendar.ts`. The field
 * around it, its label, description and message box, is `field.ts`'s.
 *
 * The behavior props, `key`, `props`, `onEmit` and `error`, are the kit's
 * `RangeCalendar` props, as `effect/ui/kit/RangeCalendar` documents them,
 * and `Field`'s `invalid`: the range, `today`, `min`, `max`, the first day
 * of the week, `months` and `disabled`. The caller holds the range and
 * handles `Picked`, for a range picked in the calendar, a preset and the
 * clear button. The field holds whether the popover shows and its month,
 * which opens on the range's first month, or today's.
 *
 * The calendar glyph is drawn inside the button, where Astryx draws it as a
 * second button out of the tab order: the kit's popover has one trigger, and
 * a press on a second one would close the popover as a press outside before
 * it opened it again.
 *
 * Left out: the popover's hidden close button; calendar systems other than
 * Gregorian; the announcement as the popover opens; `statusVariant: 'tooltip'`,
 * which hides the status message behind hover and focus; use `attached` or
 * `detached` (#146).
 */

import { layerTextReset } from "@astryxdesign/core/Layer/layerTextReset.stylex";
import { overlayPaddingReset } from "@astryxdesign/core/Layout/padding.stylex";
import {
  borderVars,
  colorVars,
  radiusVars,
  spacingVars,
  typeScaleVars,
  typographyVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import * as stylex from "@stylexjs/stylex";
import * as DateTime from "effect/DateTime";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as KitPopover from "effect/ui/kit/Popover";
import * as UiSchema from "effect/ui/UiSchema";

import {
  type CalendarLookProps,
  drawCalendar,
  HeldRangeCalendar,
  rangeCalendarFields,
  rangeState,
} from "./Calendar.ts";
import {
  clearButton,
  constraintsWhileLoading,
  focusOnClear,
} from "./DateInput.ts";
import {
  type FieldLookProps,
  type FieldLookStatusType,
  type FieldStatusType,
  type FieldStatusVariant,
  statusBorderStyles,
  statusHoverShadowStyles,
  TextField,
  wrapperStyles,
} from "./field.ts";
import { Icon } from "./Icon.ts";
import {
  elementOf,
  LAYER_GUTTER,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { layerViewportInset } from "./layerViewportInset.stylex.ts";
import { LOCALE } from "./locale.ts";
import {
  POPOVER_ENTRANCE,
  popoverPositionerStyles,
  popoverStyles,
} from "./Popover.ts";
import { Spinner } from "./Spinner.ts";
import { surfaceEdgeStyles } from "./surfaceEdge.ts";
import { inputRowSizeStyles } from "./TextInput.ts";

export type DateRangeInputSize = "sm" | "md" | "lg";
export type DateRangeInputStatusType = FieldStatusType;
export type DateRangeInputLookStatusType = FieldLookStatusType;
export type DateRangeInputStatusVariant = FieldStatusVariant;

const COARSE = "@media (pointer: coarse)";
const IOS = "@supports (-webkit-touch-callout: none)";

// Copied from Astryx 0.7.23 `DateRangeInput/DateRangeInput.tsx`, and the
// presets from `DateRangeInput/DateRangePresetList.tsx`. The trigger is a row
// with the glyph, `iconButton`'s box, before the text.
const styles = stylex.create({
  trigger: {
    display: "flex",
    alignItems: "center",
    alignSelf: "stretch",
    gap: spacingVars["--spacing-2"],
    flex: 1,
    minWidth: 0,
    borderWidth: 0,
    borderStyle: "none",
    padding: 0,
    fontFamily: typographyVars["--font-family-body"],
    fontSize: {
      default: typeScaleVars["--text-body-size"],
      [COARSE]: { [IOS]: `max(1rem, ${typeScaleVars["--text-body-size"]})` },
    },
    lineHeight: typeScaleVars["--text-body-leading"],
    color: colorVars["--color-text-primary"],
    backgroundColor: "transparent",
    outline: "none",
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    textAlign: "start",
  },
  text: {
    flex: 1,
    minWidth: 0,
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  triggerPlaceholder: {
    color: colorVars["--color-text-secondary"],
  },
  triggerDisabled: {
    cursor: "default",
  },
  iconButton: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radiusVars["--radius-element"],
  },
  popoverScroll: {
    overflowY: "auto",
    overscrollBehavior: "contain",
    maxBlockSize: stylex.firstThatWorks(
      `calc(${layerViewportInset.maxBlockSize})`,
      `calc(${layerViewportInset.maxBlockSizeFallback})`,
    ),
  },
  popoverLayout: {
    display: "flex",
    flexWrap: "wrap",
    overflow: "clip",
  },
  presetSidebar: {
    display: "flex",
    flexDirection: "column",
    gap: spacingVars["--spacing-1"],
    padding: spacingVars["--spacing-3"],
    borderInlineEndWidth: borderVars["--border-width"],
    borderInlineEndStyle: "solid",
    borderInlineEndColor: colorVars["--color-border-emphasized"],
    borderBlockEndWidth: borderVars["--border-width"],
    borderBlockEndStyle: "solid",
    borderBlockEndColor: colorVars["--color-border-emphasized"],
    marginInlineEnd: `calc(-1 * ${borderVars["--border-width"]})`,
    marginBlockEnd: `calc(-1 * ${borderVars["--border-width"]})`,
    flexGrow: 1,
    minWidth: 140,
  },
  calendarPane: {
    marginInlineStart: borderVars["--border-width"],
    flexBasis: "min-content",
    flexGrow: 1_000_000,
  },
  presetButton: {
    display: "block",
    width: "100%",
    padding: `${spacingVars["--spacing-1"]} ${spacingVars["--spacing-2"]}`,
    margin: 0,
    borderWidth: 0,
    borderStyle: "none",
    borderRadius: radiusVars["--radius-element"],
    backgroundColor: {
      default: "transparent",
      ':hover:where(:not(:disabled,[aria-disabled="true"]))': {
        "@media (hover: hover)": colorVars["--color-overlay-hover"],
      },
    },
    fontFamily: typographyVars["--font-family-body"],
    fontSize: typeScaleVars["--text-label-size"],
    lineHeight: typeScaleVars["--text-label-leading"],
    color: colorVars["--color-text-primary"],
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    textAlign: "start",
  },
  presetButtonActive: {
    backgroundColor: colorVars["--color-accent-muted"],
    color: colorVars["--color-text-accent"],
  },
  presetButtonDisabled: {
    color: colorVars["--color-text-disabled"],
    cursor: "default",
    backgroundColor: "transparent",
  },
  minWidth: {
    minWidth: 180,
  },
  popup: {
    width: "max-content",
  },
});

const Range = Schema.Struct({
  start: Schema.DateTimeUtc,
  end: Schema.DateTimeUtc,
});

const { month: _month, ...heldFields } = rangeCalendarFields;
const {
  dateConstraints: _dateConstraints,
  maxRangeSpan: _maxRangeSpan,
  minRangeSpan: _minRangeSpan,
  ...calendarFields
} = heldFields;

/** `Calendar`'s kit props for a range, without `month`. */
export const DateRangeInputProps = Schema.Struct(calendarFields);
export type DateRangeInputProps = typeof DateRangeInputProps.Type;

/** What the field emits: the range picked, or null when cleared. */
export const DateRangeInputEvents = UiSchema.TaggedEnum({
  Picked: { range: Schema.NullOr(Range) },
});

const DateRangeInputMessage = UiSchema.TaggedEnum({
  PickedDateRangeInput: { range: Range },
  ClearedDateRangeInput: {},
  RequestedOpenDateRangeInput: {},
  RequestedCloseDateRangeInput: {},
  FocusedDayDateRangeInput: {},
  RequestedMonthDateRangeInput: { month: Schema.DateTimeUtc },
});

/**
 * The month the popover opens on: the range's first, else today's clamped
 * into `min` and `max`, as Astryx's calendar opens, with the last month shown
 * no later than `max`'s and the first no earlier than `min`'s.
 */
const monthOf = (props: DateRangeInputProps) => {
  if (props.value !== null) {
    return DateTime.startOf(DateTime.toUtc(props.value.start), "month");
  }
  const months = props.months ?? 2;
  const today = DateTime.startOf(DateTime.toUtc(props.today), "month");
  const last =
    props.max === undefined
      ? today
      : DateTime.subtract(
          DateTime.startOf(DateTime.toUtc(props.max), "month"),
          { months: months - 1 },
        );
  const first =
    props.min === undefined
      ? undefined
      : DateTime.startOf(DateTime.toUtc(props.min), "month");
  const clamped = DateTime.isGreaterThan(today, last) ? last : today;
  return first !== undefined && DateTime.isLessThan(clamped, first)
    ? first
    : clamped;
};

const RangeButton = Html.ref("AstryxDateRangeInput", "button");

/**
 * The kit's `Popover` around its `RangeCalendar`, with `open` and the month
 * in its Model. It grants each request and passes the range on as
 * `Picked`, closing the popover. Its parts are the popover's, `calendar`,
 * the calendar's, `anchor`, the id the popover lines up with, `button`,
 * the field's button before `trigger`, `clear`, `preset`, a button that
 * picks a range, and `opening`, for `drawCalendar`.
 */
const HeldDateRangeInput = Html.component({
  name: "AstryxDateRangeInput",
  props: Schema.Struct({
    ...heldFields,
    isLoading: Schema.optional(Schema.Boolean),
  }),
  model: Schema.Struct({
    open: Schema.Boolean,
    isOpening: Schema.Boolean,
    month: Schema.DateTimeUtc,
  }),
  message: DateRangeInputMessage,
  events: DateRangeInputEvents,
  restore: false,
}).make({
  init: ({ props }) => ({
    open: false,
    isOpening: false,
    month: monthOf(props),
  }),
  update: {
    PickedDateRangeInput: ($, { range }) =>
      $.evolve({ open: false }).emit(DateRangeInputEvents.Picked({ range })),
    ClearedDateRangeInput: ($) =>
      $.evolve({ open: false })
        .emit(DateRangeInputEvents.Picked({ range: null }))
        .run(focusOnClear(RangeButton)),
    RequestedOpenDateRangeInput: ($) =>
      $.props.disabled === true || $.props.isLoading === true
        ? $.model
        : $.evolve({ open: true, isOpening: true, month: monthOf($.props) }),
    RequestedCloseDateRangeInput: ($) => $.evolve({ open: false }),
    FocusedDayDateRangeInput: ($) =>
      $.model.isOpening ? $.evolve({ isOpening: false }) : $.model,
    RequestedMonthDateRangeInput: ($, { month }) => $.evolve({ month }),
  },
  parts: (p, model) => {
    const anchor = p.id("anchor");
    const { isLoading: _isLoading, ...props } = p.props;
    return p.child(KitPopover.Popover, {
      props: {
        open: model.open,
        side: "bottom",
        align: "start",
        collisionPadding: LAYER_GUTTER,
        anchor,
      },
      onEmit: {
        RequestedOpen: () =>
          DateRangeInputMessage.RequestedOpenDateRangeInput(),
        RequestedClose: () =>
          DateRangeInputMessage.RequestedCloseDateRangeInput(),
        Settled: () => undefined,
      },
      parts: (popover) =>
        p.child(HeldRangeCalendar, {
          props: { ...props, month: model.month },
          onEmit: {
            Picked: ({ start, end }) =>
              DateRangeInputMessage.PickedDateRangeInput({
                range: { start, end },
              }),
            RequestedMonth: ({ month }) =>
              DateRangeInputMessage.RequestedMonthDateRangeInput({ month }),
          },
          parts: (calendar) => ({
            ...popover,
            calendar,
            anchor,
            opening: {
              isOpening: model.isOpening,
              grid: p.part("table", (b) =>
                b.on("focusin", () =>
                  DateRangeInputMessage.FocusedDayDateRangeInput(),
                ),
              ),
            },
            button: p.part("button", (b) => b.ref(RangeButton)),
            clear: p.part("button", (b) =>
              b
                .attr("type", "button")
                .on("click", () =>
                  DateRangeInputMessage.ClearedDateRangeInput(),
                ),
            ),
            preset: p.part(
              "button",
              (b, start: DateTime.Utc, end: DateTime.Utc) =>
                b.attr("type", "button").on("click", () =>
                  DateRangeInputMessage.PickedDateRangeInput({
                    range: { start, end },
                  }),
                ),
            ),
          }),
        }),
    });
  },
});

type HeldOptions<M> = Parameters<typeof HeldDateRangeInput<M>>[1];

/** A range the popover offers beside the calendar. */
export interface DateRangePreset {
  readonly label: string;
  readonly getRange: () => {
    readonly start: DateTime.DateTime;
    readonly end: DateTime.DateTime;
  };
}

/** The props that draw the field, with Astryx's names and values. */
export interface DateRangeInputLookProps
  extends FieldLookProps, Pick<CalendarLookProps, "dateConstraints"> {
  /** `md` by default. */
  readonly size?: DateRangeInputSize | undefined;
  /** The button's text while there is no range; "Select date range" by default. */
  readonly placeholder?: string | undefined;
  /** The button that clears a range; `true` by default. */
  readonly hasClear?: boolean | undefined;
  /** A spinner in the field, which keeps focus and takes no edits. */
  readonly isLoading?: boolean | undefined;
  /** Ranges offered beside the calendar. */
  readonly presets?: readonly DateRangePreset[] | undefined;
  /** The most days a range spans, both ends counted. */
  readonly maxRangeSpan?: number | undefined;
  /** The fewest days a range spans, both ends counted. */
  readonly minRangeSpan?: number | undefined;
}

export interface DateRangeInputOptions<M> extends DateRangeInputLookProps {
  /** Names the instance under its parent; two fields there each need one. */
  readonly key?: string | undefined;
  /** The kit's props, `month` and `locale` aside, and `Field`'s `invalid`. */
  readonly props: DateRangeInputProps & {
    readonly invalid?: boolean | undefined;
  };
  /** `Picked`: the range, or null when cleared. */
  readonly onEmit?: HeldOptions<M>["onEmit"];
  /** The kit's error part while `props.invalid`; "Invalid value", hidden, when left out. */
  readonly error?: string | undefined;
}

export const DateRangeInputOmittedProps = {
  value: { rule: "kit-owns-it", reason: "The kit's `props.value`." },
  onChange: { rule: "kit-owns-it", reason: "The field's `Picked`." },
  changeAction: {
    rule: "react-runtime",
    reason:
      "A React transition after `onChange`; the caller's `update` runs it.",
  },
  isDisabled: {
    rule: "kit-owns-it",
    reason: "The kit's and `Field`'s `props.disabled`.",
  },
  min: { rule: "kit-owns-it", reason: "The kit's `props.min`." },
  max: { rule: "kit-owns-it", reason: "The kit's `props.max`." },
  numberOfMonths: {
    rule: "kit-owns-it",
    reason: "The kit's `props.months`, two unless it says otherwise.",
  },
  weekStartsOn: {
    rule: "kit-owns-it",
    reason:
      "The kit's `props.firstDayOfWeek`, Sunday unless it says otherwise.",
  },
  calendar: {
    rule: "out-of-scope",
    reason: "The port draws Gregorian months only.",
  },
  disabledMessage: {
    rule: "out-of-scope",
    reason: "A tooltip on the field, which no caller in the app shows.",
  },
  labelTooltip: {
    rule: "out-of-scope",
    reason: "A tooltip beside the label, which no caller in the app shows.",
  },
  presentation: {
    rule: "out-of-scope",
    reason:
      "The bottom sheet under a finger; the popover is the one presentation.",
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

const SHORT = new Intl.DateTimeFormat(LOCALE, {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});
const SHORT_WITH_YEAR = new Intl.DateTimeFormat(LOCALE, {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

/** Astryx's `formatRangeDisplay`: the year shows unless both ends are this year. */
const formatRange = (
  range: { readonly start: DateTime.DateTime; readonly end: DateTime.DateTime },
  today: DateTime.DateTime,
) => {
  const year = (date: DateTime.DateTime) =>
    DateTime.getPartUtc(DateTime.toUtc(date), "year");
  const format =
    year(range.start) === year(range.end) && year(range.start) === year(today)
      ? SHORT
      : SHORT_WITH_YEAR;
  const at = (date: DateTime.DateTime) =>
    format.format(DateTime.toDate(DateTime.toUtc(date)));
  return `${at(range.start)} – ${at(range.end)}`;
};

const sameDay = (a: DateTime.DateTime, b: DateTime.DateTime) =>
  DateTime.formatIsoDateUtc(DateTime.toUtc(a)) ===
  DateTime.formatIsoDateUtc(DateTime.toUtc(b));

/**
 * A labelled date range field with Astryx's look, over the kit's `Popover`
 * and `RangeCalendar`: the label, the description when there is one, the
 * bordered box with the button showing the range, the message box, and the
 * presets and calendar in a popover. The field keeps whether its popover
 * shows, so a view that draws several gives each a `key`.
 */
export const DateRangeInput = <M>(
  h: Html.H<M>,
  options: DateRangeInputOptions<M>,
) => {
  const size = options.size ?? "md";
  const { invalid, ...props } = options.props;
  const isLoading = options.isLoading === true;
  const isDisabled = props.disabled === true;
  const isOff = isDisabled || isLoading;
  const placeholder = options.placeholder ?? "Select date range";
  const text =
    props.value === null ? "" : formatRange(props.value, props.today);
  const dateConstraints = constraintsWhileLoading(
    isLoading,
    options.dateConstraints,
  );
  const spans = {
    maxRangeSpan: options.maxRangeSpan,
    minRangeSpan: options.minRangeSpan,
  };
  return HeldDateRangeInput(h, {
    key: options.key,
    props: {
      ...props,
      ...spans,
      dateConstraints,
      months: props.months ?? 2,
      isLoading,
    },
    onEmit: options.onEmit,
    view: (field) => {
      const state = rangeState(
        {
          ...props,
          month: field.calendar.months[0].month,
          months: props.months ?? 2,
        },
        field.calendar.anchor,
        spans,
      );
      const presets = options.presets ?? [];
      return TextField(h, {
        id: "date-range-input",
        look: options,
        props: { disabled: isOff, invalid },
        error: options.error,
        control: ({ control, status, isAttached, describedBy }) => [
          withStyleX(
            withThemeProps(elementOf(h, "div"), "date-range-input", {
              size,
              status,
              disabled: isDisabled ? "disabled" : undefined,
            }),
            [
              wrapperStyles.base,
              wrapperStyles.textField,
              styles.minWidth,
              inputRowSizeStyles[size],
              isOff && wrapperStyles.disabled,
              status !== undefined && statusBorderStyles[status],
              status !== undefined && !isOff && statusHoverShadowStyles[status],
              options.controlXstyle,
            ],
          )
            .attr("id", field.anchor)
            .children(
              withStyleX(
                control(
                  field
                    .trigger({
                      element: field.button(elementOf(h, "button")),
                      disabled: isDisabled,
                    })
                    // The field is disabled while loading, for its grey label,
                    // and would disable the button, which must keep focus. Of
                    // two `forward`s the first set runs last, so this one wins.
                    .forward((node) =>
                      isLoading && !isDisabled
                        ? node.disabled(false).attr("aria-disabled", "true")
                        : node,
                    ),
                ),
                [styles.trigger, isOff && styles.triggerDisabled],
              )
                .attr("aria-label", `${options.label}: ${text || placeholder}`)
                .attr("aria-invalid", invalid === true ? "true" : undefined)
                .attr("aria-describedby", describedBy)
                .attr("aria-busy", isLoading ? "true" : undefined)
                .children(
                  withStyleX(elementOf(h, "span"), styles.iconButton).children(
                    withThemeProps(
                      Icon(h, {
                        icon: "calendar",
                        size: "sm",
                        color: "secondary",
                      }),
                      "date-range-input-toggle-icon",
                      { state: field.open ? "expanded" : "collapsed" },
                    ),
                  ),
                  withStyleX(elementOf(h, "span"), [
                    styles.text,
                    text === "" && styles.triggerPlaceholder,
                  ]).children(text || placeholder),
                ),
              options.hasClear !== false &&
                props.value !== null &&
                props.readOnly !== true &&
                !isOff &&
                clearButton(
                  h,
                  `Clear ${options.label}`,
                  field.clear(elementOf(h, "button")),
                ),
              isLoading &&
                Spinner(h, { size: "sm" }).attr("aria-hidden", "true"),
              status !== undefined &&
                isAttached &&
                withThemeProps(
                  Icon(h, { icon: status, size: "md", color: status }),
                  "input-status-icon",
                  { size: "md", status },
                ),
            ),
          field.portal(elementOf(h, "div"))?.children(
            field
              .positioner(
                withStyleX(elementOf(h, "div"), [
                  layerTextReset.reset,
                  overlayPaddingReset.reset,
                  popoverPositionerStyles.base,
                ]),
              )
              .children(
                withStyleX(
                  withThemeProps(
                    field.popup(elementOf(h, "div")),
                    "popover",
                    {},
                  ),
                  [
                    surfaceEdgeStyles.edgeWithFocusRing,
                    popoverStyles.contentWrapper,
                    popoverStyles.surface,
                    popoverStyles.surfaceViewportFit,
                    styles.popup,
                    POPOVER_ENTRANCE[field.side],
                  ],
                )
                  .attr("aria-label", "Choose date range")
                  .children(
                    withStyleX(
                      elementOf(h, "div"),
                      styles.popoverScroll,
                    ).children(
                      withStyleX(
                        elementOf(h, "div"),
                        styles.popoverLayout,
                      ).children(
                        presets.length > 0 &&
                          withStyleX(
                            withThemeProps(
                              elementOf(h, "div"),
                              "date-range-input-presets",
                              {},
                            ),
                            styles.presetSidebar,
                          )
                            .attr("role", "group")
                            .attr("aria-label", "Preset date ranges")
                            .children(
                              ...presets.map((preset) => {
                                const range = preset.getRange();
                                const start = DateTime.toUtc(range.start);
                                const end = DateTime.toUtc(range.end);
                                const isActive =
                                  props.value !== null &&
                                  sameDay(props.value.start, start) &&
                                  sameDay(props.value.end, end);
                                const span =
                                  Math.round(
                                    (DateTime.toEpochMillis(end) -
                                      DateTime.toEpochMillis(start)) /
                                      86_400_000,
                                  ) + 1;
                                const isOut = (date: DateTime.Utc) =>
                                  (props.min !== undefined &&
                                    DateTime.isLessThan(
                                      date,
                                      DateTime.removeTime(
                                        DateTime.toUtc(props.min),
                                      ),
                                    )) ||
                                  (props.max !== undefined &&
                                    DateTime.isGreaterThan(
                                      date,
                                      DateTime.removeTime(
                                        DateTime.toUtc(props.max),
                                      ),
                                    )) ||
                                  (options.dateConstraints ?? []).some(
                                    (allows) => !allows(date),
                                  );
                                const isPresetDisabled =
                                  isOff ||
                                  (options.maxRangeSpan !== undefined &&
                                    span > options.maxRangeSpan) ||
                                  (options.minRangeSpan !== undefined &&
                                    span < options.minRangeSpan) ||
                                  isOut(start) ||
                                  isOut(end);
                                const button = elementOf(h, "button")
                                  .key(preset.label)
                                  .attr(
                                    "aria-current",
                                    isActive ? "true" : undefined,
                                  )
                                  .attr(
                                    "aria-disabled",
                                    isPresetDisabled ? "true" : undefined,
                                  );
                                return withStyleX(
                                  withThemeProps(
                                    isPresetDisabled
                                      ? button.attr("type", "button")
                                      : field.preset(button, start, end),
                                    "date-range-input-preset",
                                    {
                                      selected: isActive
                                        ? "selected"
                                        : undefined,
                                      disabled: isPresetDisabled
                                        ? "disabled"
                                        : undefined,
                                    },
                                  ),
                                  [
                                    focusOutlineStyles.focusVisible,
                                    styles.presetButton,
                                    isActive && styles.presetButtonActive,
                                    isPresetDisabled &&
                                      styles.presetButtonDisabled,
                                  ],
                                ).children(preset.label);
                              }),
                            ),
                        drawCalendar(
                          h,
                          field.calendar,
                          state,
                          {
                            dateConstraints,
                            xstyle: presets.length > 0 && styles.calendarPane,
                          },
                          field.opening,
                        ).key("calendar"),
                      ),
                    ),
                  ),
              ),
          ),
        ],
      });
    },
  });
};
