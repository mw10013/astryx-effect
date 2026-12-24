// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Calendar`, its look ported from Astryx 0.7.23
 * `Calendar/Calendar.tsx`, `Calendar/styles.ts` and
 * `Calendar/dayCellUtils.ts`, and drawn on the kit's `Calendar`, or the
 * kit's `RangeCalendar` when `mode` is `range`.
 *
 * The behavior props, `key`, `props` and `onEmit`, are the kit's, as
 * `effect/ui/kit/Calendar` and `effect/ui/kit/RangeCalendar` document them:
 * the value, the first month shown and the number of months, `today`,
 * `min`, `max`, the first day of the week, `disabled` and `readOnly`. The
 * caller holds the value and the month, as the kit asks: it handles
 * `Picked` and `RequestedMonth`. The first day of the week is Sunday unless
 * `props.firstDayOfWeek` says otherwise, as Astryx's is, and the names and
 * labels are in `LOCALE`.
 *
 * Every day the grid shows is drawn; Astryx's six rows unless
 * `hasVariableRowCount`. A day outside its month, refused by
 * `dateConstraints`, or out of the range spans from a range's first press is
 * the kit's unavailable day: it keeps focus, reads as disabled and picks
 * nothing, as Astryx's does. A day out of `min` and `max` is natively
 * disabled.
 *
 * A range's first press draws its day as the selected start, and the kit's
 * preview, from that day to the day last hovered or focused, as Astryx's
 * hover band. The kit draws the preview on focus too, where Astryx's follows
 * the pointer alone. A second press on the start ends a one-day range, or
 * clears the start when `minRangeSpan` refuses one.
 *
 * Tab lands on the value, or a range's start, else today, else the first day
 * in `min` and `max`. Once a day has had focus it lands on that day, until
 * the month changes.
 * When that day is refused, the kit keeps a value, and from any other day
 * takes the next allowed one shown, else the last before it. Astryx goes
 * from a refused value to today, then to the month's first allowed day, and
 * in a range starts from today. In `DateInput`, `DateTimeInput` and
 * `DateRangeInput` it lands there on every opening, and without a value goes
 * from a refused today to the first allowed day, as Astryx's does.
 *
 * Left out: the calendar systems other than Gregorian; the screen-reader
 * announcements of a range's start, end and clearing; the press feedback
 * under touch.
 */

import {
  colorVars,
  durationVars,
  easeVars,
  fontWeightVars,
  radiusVars,
  sizeVars,
  spacingVars,
  typeScaleVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import { interactionOverlayStyles } from "@astryxdesign/core/utils/interactionOverlay.stylex";
import * as stylex from "@stylexjs/stylex";
import * as DateTime from "effect/DateTime";
import * as Predicate from "effect/Predicate";
import * as Schema from "effect/Schema";
import * as SchemaGetter from "effect/SchemaGetter";
import * as Html from "effect/ui/html/Html";
import * as KitCalendar from "effect/ui/kit/Calendar";
import * as KitRangeCalendar from "effect/ui/kit/RangeCalendar";
import * as Mount from "effect/ui/Mount";
import * as UiSchema from "effect/ui/UiSchema";

import { Button } from "./Button.ts";
import { Icon } from "./Icon.ts";
import {
  elementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { LOCALE } from "./locale.ts";
import { visuallyHiddenStyles } from "./VisuallyHidden.ts";

export type CalendarMode = "single" | "range";

// Copied from Astryx 0.7.23 `Calendar/styles.ts`.
const calendarStyles = stylex.create({
  calendar: {
    display: "inline-block",
    padding: spacingVars["--spacing-3"],
    minWidth: "220px",
  },
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacingVars["--spacing-2"],
    gap: spacingVars["--spacing-2"],
  },
  monthYearLabel: {
    flex: 1,
    textAlign: "center",
    fontWeight: fontWeightVars["--font-weight-semibold"],
    fontSize: typeScaleVars["--text-label-size"],
    lineHeight: typeScaleVars["--text-label-leading"],
    color: colorVars["--color-text-primary"],
  },
  monthsContainer: {
    display: "flex",
    flexWrap: "wrap",
    gap: spacingVars["--spacing-4"],
  },
  navIcon: {
    display: "inline-flex",
  },
  // Astryx's `rtlStyles.mirror`.
  mirror: {
    transform: { default: null, ':is([dir="rtl"] *)': "scaleX(-1)" },
  },
});

// Copied from Astryx 0.7.23 `Calendar/styles.ts`. The grid is the kit's
// `<table>`, its row groups and rows `display: contents` as Astryx's rows
// are, and its header and data cells reset to Astryx's `<div>`s.
const monthGridStyles = stylex.create({
  monthGrid: {
    flex: "1 1 0",
  },
  dayName: {
    minWidth: sizeVars["--size-element-md"],
    height: `calc(${sizeVars["--size-element-md"]} + ${spacingVars["--spacing-1"]})`,
    paddingTop: 0,
    paddingInline: 0,
    paddingBottom: spacingVars["--spacing-1"],
    boxSizing: "border-box",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    fontWeight: fontWeightVars["--font-weight-normal"],
    color: colorVars["--color-text-secondary"],
  },
  weekNumberHeader: {
    width: sizeVars["--size-element-md"],
  },
  daysGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(7, minmax(min-content, 1fr))",
    borderSpacing: 0,
  },
  daysGridWithNumbers: {
    gridTemplateColumns: "auto repeat(7, minmax(min-content, 1fr))",
  },
  weekNumber: {
    width: sizeVars["--size-element-md"],
    height: sizeVars["--size-element-md"],
    padding: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    fontWeight: fontWeightVars["--font-weight-normal"],
    color: colorVars["--color-text-secondary"],
  },
  weekRow: {
    display: "contents",
  },
});

const BAND_INSET = "2px";
const HIT_BLEED = "-2px";
// The kit marks each day of the range it shows, the preview while a range's
// first press is set; the band before the day reads those marks.
const IN_PREVIEW = ":has(~ [data-in-range])";
const PREVIEW_START = ":has(~ [data-range-start])";
const PREVIEW_END = ":has(~ [data-range-end])";

// Copied from Astryx 0.7.23 `Calendar/styles.ts`: `dayCellStyles` and
// `dayCellTheme`.
const dayCellStyles = stylex.create({
  cell: {
    position: "relative",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    minHeight: sizeVars["--size-element-md"],
    boxSizing: "border-box",
    padding: BAND_INSET,
    isolation: "isolate",
  },
  rangeBg: {
    position: "absolute",
    top: BAND_INSET,
    bottom: BAND_INSET,
    insetInlineStart: 0,
    insetInlineEnd: 0,
    backgroundColor: colorVars["--color-accent-muted"],
  },
  rangeBgRadiusStart: {
    insetInlineStart: BAND_INSET,
    borderStartStartRadius: radiusVars["--radius-full"],
    borderEndStartRadius: radiusVars["--radius-full"],
  },
  rangeBgRadiusEnd: {
    insetInlineEnd: BAND_INSET,
    borderStartEndRadius: radiusVars["--radius-full"],
    borderEndEndRadius: radiusVars["--radius-full"],
  },
  rangeInsetStart: {
    insetInlineStart: BAND_INSET,
  },
  rangeInsetEnd: {
    insetInlineEnd: BAND_INSET,
  },
  previewBg: {
    display: { default: "none", [IN_PREVIEW]: "block" },
    position: "absolute",
    top: BAND_INSET,
    bottom: BAND_INSET,
    insetInlineStart: { default: 0, [PREVIEW_START]: BAND_INSET },
    insetInlineEnd: { default: 0, [PREVIEW_END]: BAND_INSET },
    borderStartStartRadius: {
      default: 0,
      [PREVIEW_START]: radiusVars["--radius-full"],
    },
    borderEndStartRadius: {
      default: 0,
      [PREVIEW_START]: radiusVars["--radius-full"],
    },
    borderStartEndRadius: {
      default: 0,
      [PREVIEW_END]: radiusVars["--radius-full"],
    },
    borderEndEndRadius: {
      default: 0,
      [PREVIEW_END]: radiusVars["--radius-full"],
    },
    backgroundColor: colorVars["--color-overlay-hover"],
  },
  previewBgRadiusStart: {
    insetInlineStart: BAND_INSET,
    borderStartStartRadius: radiusVars["--radius-full"],
    borderEndStartRadius: radiusVars["--radius-full"],
  },
  previewBgRadiusEnd: {
    insetInlineEnd: BAND_INSET,
    borderStartEndRadius: radiusVars["--radius-full"],
    borderEndEndRadius: radiusVars["--radius-full"],
  },
  day: {
    minWidth: sizeVars["--size-element-sm"],
    minHeight: sizeVars["--size-element-sm"],
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radiusVars["--radius-full"],
    borderWidth: 0,
    borderStyle: "none",
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    fontFamily: "inherit",
    fontSize: typeScaleVars["--text-body-size"],
    lineHeight: typeScaleVars["--text-body-leading"],
    padding: 0,
    position: "relative",
    zIndex: 1,
    transitionProperty: {
      default: "background-color, color",
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    transitionDuration: durationVars["--duration-fast"],
    transitionTimingFunction: easeVars["--ease-standard"],
    color: colorVars["--color-text-primary"],
    backgroundColor: "transparent",
    "::before": {
      content: '""',
      position: "absolute",
      top: HIT_BLEED,
      insetInlineEnd: HIT_BLEED,
      bottom: HIT_BLEED,
      insetInlineStart: HIT_BLEED,
    },
  },
  dayOutside: {
    opacity: 0.5,
    color: colorVars["--color-text-secondary"],
  },
  dayToday: {
    boxShadow: `inset 0 0 0 1px ${colorVars["--color-border-emphasized"]}`,
  },
  dayTodayInRange: {
    boxShadow: `inset 0 0 0 1px ${colorVars["--color-text-primary"]}`,
  },
  daySelected: {
    forcedColorAdjust: "none",
    backgroundColor: {
      default: colorVars["--color-accent"],
      "@media (forced-colors: active)": "Highlight",
    },
    color: {
      default: colorVars["--color-on-accent"],
      "@media (forced-colors: active)": "HighlightText",
    },
  },
  dayDisabled: {
    cursor: "default",
    opacity: 0.3,
    backgroundImage: {
      default: "none",
      ':hover:where(:not(:disabled,[aria-disabled="true"]))': {
        "@media (hover: hover)": "none",
      },
    },
  },
});

/** A day's date, normalized to midnight UTC as the kit's are. */
type Day = DateTime.Utc;

const sameDay = (a: Day, b: Day) =>
  DateTime.formatIsoDateUtc(a) === DateTime.formatIsoDateUtc(b);
const sameMonth = (a: Day, b: Day) =>
  DateTime.getPartUtc(a, "year") === DateTime.getPartUtc(b, "year") &&
  DateTime.getPartUtc(a, "month") === DateTime.getPartUtc(b, "month");
const toDay = (date: DateTime.DateTime): Day => DateTime.removeTime(date);
const addDays = (date: Day, days: number): Day => DateTime.add(date, { days });
const daysBetween = (a: Day, b: Day) =>
  Math.round(
    (DateTime.toEpochMillis(b) - DateTime.toEpochMillis(a)) / 86_400_000,
  );
const isBefore = (a: Day, b: Day) => DateTime.isLessThan(a, b);

const DATE_LABEL = new Intl.DateTimeFormat(LOCALE, {
  weekday: "long",
  year: "numeric",
  month: "long",
  day: "numeric",
  timeZone: "UTC",
});
const DAY_NUMBER = new Intl.NumberFormat(LOCALE);
const WEEK_FIELD = (() => {
  try {
    return (
      new Intl.DisplayNames(LOCALE, { type: "dateTimeField" }).of(
        "weekOfYear",
      ) ?? "week"
    );
  } catch {
    return "week";
  }
})();

/** The ISO 8601 week of the row, numbered by its Thursday. */
const isoWeek = (week: readonly Day[]): number => {
  const first = week[0] ?? DateTime.makeUnsafe(0);
  const weekday = DateTime.getPartUtc(first, "weekDay");
  const thursday = addDays(first, (4 - weekday + 7) % 7);
  const yearStart = DateTime.makeUnsafe({
    year: DateTime.getPartUtc(thursday, "year"),
    month: 1,
    day: 1,
  });
  return Math.floor(daysBetween(toDay(yearStart), thursday) / 7) + 1;
};

type DateConstraint = (date: DateTime.Utc) => boolean;

/** `dateConstraints` as a component's prop, which DevTools logs by name. */
export const DateConstraints = Schema.Array(
  Schema.declare((u): u is DateConstraint => Predicate.isFunction(u), {
    expected: "a date constraint",
    toCodecJson: () =>
      Schema.link<DateConstraint>()(Schema.String, {
        decode: SchemaGetter.forbidden(() => "a function has no JSON form"),
        encode: SchemaGetter.transform((constraint) => constraint.name),
      }),
  }),
);

/** The look props, with Astryx's names and values. */
export interface CalendarLookProps {
  /** Draws the days of the months before and after; `true` by default. */
  readonly hasOutsideDays?: boolean | undefined;
  /** Draws each row's ISO 8601 week number before it. */
  readonly hasWeekNumbers?: boolean | undefined;
  /** Gives each month only the rows it needs, where Astryx draws six. */
  readonly hasVariableRowCount?: boolean | undefined;
  /**
   * Each takes a day, at midnight UTC, and returns whether it can be
   * picked; a day any of them refuses is unavailable.
   */
  readonly dateConstraints?: readonly DateConstraint[] | undefined;
  /** StyleX styles merged after the calendar's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

type KitCalendarOptions<M> = Parameters<typeof KitCalendar.Calendar<M>>[1];
type KitRangeCalendarOptions<M> = Parameters<
  typeof KitRangeCalendar.RangeCalendar<M>
>[1];

/** The kit's parts this file draws, which a date picker's parts carry too. */
export type CalendarGridParts<M> = Pick<
  Parameters<KitCalendarOptions<M>["view"]>[0],
  "root" | "previous" | "next" | "weekday" | "weekdays" | "months"
>;

/**
 * The kit's `Calendar` props without `locale`, which is `LOCALE`, `calendar`,
 * which is Gregorian, and `unavailable`, which `dateConstraints` gives.
 */
export type CalendarKitProps = Omit<
  KitCalendar.CalendarProps,
  "locale" | "calendar" | "unavailable"
>;
/** The kit's `RangeCalendar` props, without the ones `CalendarKitProps` drops. */
export type RangeCalendarKitProps = Omit<
  KitRangeCalendar.RangeCalendarProps,
  "locale" | "calendar" | "unavailable"
>;

/** One day picked, on the kit's `Calendar`. */
export interface CalendarSingleProps<M> extends Pick<
  KitCalendarOptions<M>,
  "key" | "onEmit"
> {
  readonly mode?: "single" | undefined;
  readonly props: CalendarKitProps;
}

/** A range picked with two presses, on the kit's `RangeCalendar`. */
export interface CalendarRangeProps<M> extends Pick<
  KitRangeCalendarOptions<M>,
  "key" | "onEmit"
> {
  readonly mode: "range";
  readonly props: RangeCalendarKitProps;
  /** The most days a range spans, both ends counted. */
  readonly maxRangeSpan?: number | undefined;
  /** The fewest days a range spans, both ends counted. */
  readonly minRangeSpan?: number | undefined;
}

export type CalendarProps<M> = CalendarLookProps &
  (CalendarSingleProps<M> | CalendarRangeProps<M>);

/** Every Astryx prop the port takes, for `src/props.test.ts`. */
export type CalendarAstryxProps = CalendarLookProps &
  Pick<CalendarRangeProps<never>, "maxRangeSpan" | "minRangeSpan"> & {
    readonly mode?: CalendarMode | undefined;
  };

export const CalendarOmittedProps = {
  value: { rule: "kit-owns-it", reason: "The kit's `props.value`." },
  defaultValue: {
    rule: "kit-owns-it",
    reason: "The kit's calendar is controlled: the caller holds `props.value`.",
  },
  onChange: { rule: "kit-owns-it", reason: "The kit's `Picked` event." },
  numberOfMonths: { rule: "kit-owns-it", reason: "The kit's `props.months`." },
  min: { rule: "kit-owns-it", reason: "The kit's `props.min`." },
  max: { rule: "kit-owns-it", reason: "The kit's `props.max`." },
  focusDate: { rule: "kit-owns-it", reason: "The kit's `props.month`." },
  onFocusDateChange: {
    rule: "kit-owns-it",
    reason: "The kit's `RequestedMonth` event.",
  },
  handleRef: {
    rule: "react-runtime",
    reason: "A React ref; the caller moves the month with `props.month`.",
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
} satisfies OmittedProps;

/** What the grid draws a day by: the kit's props, read once per view. */
export interface CalendarState {
  readonly today: Day;
  readonly min: Day | null;
  readonly max: Day | null;
  readonly disabled: boolean;
  /** The single day picked. */
  readonly selected: Day | null;
  /** The committed range, or the first press of one in progress. */
  readonly range: { readonly start: Day; readonly end: Day } | null;
  /** A range's first press; the kit's preview runs from it. */
  readonly anchor: Day | null;
  readonly mode: CalendarMode;
  readonly maxRangeSpan?: number | undefined;
  readonly minRangeSpan?: number | undefined;
}

const nullable = (date: DateTime.DateTime | null | undefined) =>
  date === null || date === undefined ? null : toDay(date);

/** The grid's state from the kit's `Calendar` props. */
export const singleState = (props: CalendarKitProps): CalendarState => ({
  today: toDay(props.today),
  min: nullable(props.min),
  max: nullable(props.max),
  disabled: props.disabled === true,
  selected: nullable(props.value),
  range: null,
  anchor: null,
  mode: "single",
});

/** The grid's state from the kit's `RangeCalendar` props and its first press. */
export const rangeState = (
  props: RangeCalendarKitProps,
  anchor: DateTime.DateTime | null,
  spans: {
    maxRangeSpan?: number | undefined;
    minRangeSpan?: number | undefined;
  },
): CalendarState => {
  const anchorDay = nullable(anchor);
  return {
    today: toDay(props.today),
    min: nullable(props.min),
    max: nullable(props.max),
    disabled: props.disabled === true,
    selected: null,
    range:
      anchorDay === null
        ? props.value === null
          ? null
          : { start: toDay(props.value.start), end: toDay(props.value.end) }
        : { start: anchorDay, end: anchorDay },
    anchor: anchorDay,
    mode: "range",
    ...spans,
  };
};

const isOutOfBounds = (state: Pick<CalendarState, "min" | "max">, date: Day) =>
  (state.min !== null && isBefore(date, state.min)) ||
  (state.max !== null && isBefore(state.max, date));

/** Astryx's `isDateDisabled`, with a day of another month disabled too. */
const isUnavailable = (
  state: Pick<
    CalendarState,
    "min" | "max" | "anchor" | "minRangeSpan" | "maxRangeSpan"
  >,
  look: CalendarLookProps,
  date: Day,
): boolean => {
  if (isOutOfBounds(state, date)) return true;
  if (state.anchor !== null) {
    const distance = Math.abs(daysBetween(state.anchor, date));
    if (state.maxRangeSpan !== undefined && distance > state.maxRangeSpan - 1)
      return true;
    if (
      state.minRangeSpan !== undefined &&
      distance > 0 &&
      distance < state.minRangeSpan - 1
    )
      return true;
  }
  return (look.dateConstraints ?? []).some((allows) => !allows(date));
};

/** Why a day can't be picked on its own: out of `min` and `max`, or refused. */
export const refusalOf = (
  bounds: Pick<CalendarKitProps, "min" | "max">,
  look: Pick<CalendarLookProps, "dateConstraints">,
  date: Day,
): "out-of-bounds" | "unavailable" | undefined => {
  const state = { min: nullable(bounds.min), max: nullable(bounds.max) };
  return isOutOfBounds(state, date)
    ? "out-of-bounds"
    : isUnavailable({ ...state, anchor: null }, look, date)
      ? "unavailable"
      : undefined;
};

const inRange = (state: CalendarState, date: Day) =>
  state.range !== null &&
  !isBefore(date, state.range.start) &&
  !isBefore(state.range.end, date);

const ROWS = 6;

/**
 * The days of the months shown and of the rows around them that can't be
 * picked, for the kit's `unavailable`: those outside the months, and those
 * `state` or `dateConstraints` refuses.
 */
export const unavailableDays = (
  shown: Pick<CalendarKitProps, "month" | "months" | "firstDayOfWeek">,
  state: CalendarState,
  look: Pick<CalendarLookProps, "dateConstraints">,
): readonly Day[] => {
  const months = Math.max(1, Math.floor(shown.months ?? 1));
  const weekStartsOn = shown.firstDayOfWeek ?? 0;
  const start = DateTime.startOf(toDay(shown.month), "month");
  const end = DateTime.add(start, { months });
  const first = DateTime.startOf(start, "week", { weekStartsOn });
  const lastGrid = DateTime.startOf(
    DateTime.add(start, { months: months - 1 }),
    "week",
    { weekStartsOn },
  );
  return Array.from(
    { length: daysBetween(first, lastGrid) + ROWS * 7 },
    (_, index) => addDays(first, index),
  ).filter(
    (date) =>
      isBefore(date, start) ||
      !isBefore(date, end) ||
      isUnavailable(state, look, date),
  );
};

const {
  locale: _locale,
  calendar: _calendar,
  unavailable: _unavailable,
  ...kitFields
} = KitRangeCalendar.RangeCalendarProps.fields;

/** The fields of `RangeCalendarKitProps`, with `dateConstraints` and the range spans. */
export const rangeCalendarFields = {
  ...kitFields,
  dateConstraints: Schema.optional(DateConstraints),
  maxRangeSpan: Schema.optional(Schema.Number),
  minRangeSpan: Schema.optional(Schema.Number),
};

const ReportAnchor = Mount.makeStream(
  "Calendar.ReportAnchor",
  { args: { anchor: Schema.NullOr(Schema.DateTimeUtc) } },
  (_node, _args, changes) => changes,
);

const HeldRangeCalendarMessage = UiSchema.TaggedEnum({
  PickedHeldRange: { start: Schema.DateTimeUtc, end: Schema.DateTimeUtc },
  RequestedMonthHeldRange: { month: Schema.DateTimeUtc },
  ChangedAnchorHeldRange: { anchor: Schema.NullOr(Schema.DateTimeUtc) },
});

/**
 * The kit's `RangeCalendar`, with the days `dateConstraints` and the spans
 * refuse unavailable. The spans run from the range's first press, which the
 * kit gives only through its parts, so a mount on `root` copies it into this
 * component's Model.
 */
export const HeldRangeCalendar = Html.component({
  name: "AstryxRangeCalendar",
  props: Schema.Struct(rangeCalendarFields),
  model: Schema.Struct({ anchor: Schema.NullOr(Schema.DateTimeUtc) }),
  message: HeldRangeCalendarMessage,
  events: KitRangeCalendar.RangeCalendarEvents,
  restore: false,
}).make({
  init: () => ({ anchor: null }),
  update: {
    // The kit drops the first press before it emits, so a range refused here
    // clears the start, as Astryx's `pickRangeDay` does.
    PickedHeldRange: ($, { start, end }) =>
      daysBetween(start, end) + 1 < ($.props.minRangeSpan ?? 1)
        ? $.model
        : $.emit(KitRangeCalendar.RangeCalendarEvents.Picked({ start, end })),
    RequestedMonthHeldRange: ($, { month }) =>
      $.emit(KitRangeCalendar.RangeCalendarEvents.RequestedMonth({ month })),
    ChangedAnchorHeldRange: ($, { anchor }) => $.evolve({ anchor }),
  },
  parts: (p, model) => {
    const { dateConstraints, maxRangeSpan, minRangeSpan, ...props } = p.props;
    return p.child(KitRangeCalendar.RangeCalendar, {
      props: {
        ...props,
        firstDayOfWeek: props.firstDayOfWeek ?? 0,
        locale: LOCALE,
        unavailable: unavailableDays(
          props,
          rangeState(props, model.anchor, { maxRangeSpan, minRangeSpan }),
          { dateConstraints },
        ),
      },
      onEmit: {
        Picked: ({ start, end }) =>
          HeldRangeCalendarMessage.PickedHeldRange({ start, end }),
        RequestedMonth: ({ month }) =>
          HeldRangeCalendarMessage.RequestedMonthHeldRange({ month }),
      },
      parts: (calendar) => ({
        ...calendar,
        root: p.part(calendar.root, (b) =>
          b.onMount(
            ReportAnchor({ anchor: calendar.anchor }).pipe(
              Mount.map(({ anchor }) =>
                HeldRangeCalendarMessage.ChangedAnchorHeldRange({ anchor }),
              ),
            ),
          ),
        ),
      }),
    });
  },
});

/**
 * What a popover adds to its calendar as it opens. The kit's `Calendar` keeps
 * the day last focused while its month stays the same, so until a day has
 * focus, `isOpening`, the port places the tab stop, which the popover focuses.
 * `grid` tells the popover that a day has it.
 */
export interface CalendarOpening<M> {
  readonly isOpening: boolean;
  readonly grid: CalendarGridParts<M>["months"][number]["grid"];
}

const openingDay = (
  months: readonly Pick<
    CalendarGridParts<never>["months"][number],
    "month" | "weeks"
  >[],
  state: CalendarState,
  look: CalendarLookProps,
): Day | undefined => {
  const days = months.flatMap(({ month, weeks }) =>
    weeks.flat().filter((date) => sameMonth(date, month)),
  );
  const value = state.selected ?? state.range?.start;
  const allowed = days.filter((date) => !isUnavailable(state, look, date));
  return (
    days.find(
      (date) =>
        value !== undefined &&
        sameDay(date, value) &&
        !isOutOfBounds(state, date),
    ) ??
    allowed.find((date) => sameDay(date, state.today)) ??
    allowed[0]
  );
};

/**
 * Draws the kit's calendar parts with Astryx's look: the header with its
 * month buttons and title, and each month's grid. `DateInput` draws its
 * popup's calendar with it.
 */
export const drawCalendar = <M>(
  h: Html.H<M>,
  calendar: CalendarGridParts<M>,
  state: CalendarState,
  look: CalendarLookProps,
  opening?: CalendarOpening<M>,
) => {
  const tabStop =
    opening?.isOpening === true
      ? openingDay(calendar.months, state, look)
      : undefined;
  const hasOutsideDays = look.hasOutsideDays !== false;
  const hasWeekNumbers = look.hasWeekNumbers === true;
  const firstMonth = calendar.months[0].month;
  const isAtLimit = {
    prev: state.min !== null && !isBefore(state.min, firstMonth),
    next:
      state.max !== null &&
      isBefore(
        state.max,
        DateTime.add(firstMonth, { months: calendar.months.length }),
      ),
  };
  const navButton = (
    part: CalendarGridParts<M>["previous"],
    nav: "prev" | "next",
  ) => {
    const element = part(elementOf(h, "button"));
    return Button(h, {
      label: nav === "prev" ? "Previous month" : "Next month",
      variant: "ghost",
      isIconOnly: true,
      icon: withStyleX(elementOf(h, "span"), [
        calendarStyles.navIcon,
        calendarStyles.mirror,
      ]).children(
        Icon(h, {
          icon: nav === "prev" ? "chevronLeft" : "chevronRight",
          size: "sm",
          color: "inherit",
        }),
      ),
      element: withThemeProps(
        // Focusable, as Astryx's, so the press that reaches the last month
        // allowed keeps focus. The kit's step then does nothing. Out of the
        // Tab order, so a popover opens with focus on a day.
        isAtLimit[nav] && !state.disabled
          ? element
              .disabled(false)
              .attr("aria-disabled", "true")
              .attr("tabindex", "-1")
          : element,
        "calendar-nav",
        { nav },
      ),
    });
  };
  const disabledOf = (date: Day, gridMonth: Day) =>
    !sameMonth(date, gridMonth) || isUnavailable(state, look, date);
  const month = (parts: CalendarGridParts<M>["months"][number]) => {
    const weeks = [...parts.weeks];
    while (look.hasVariableRowCount !== true && weeks.length < ROWS) {
      const last = weeks.at(-1) ?? [];
      weeks.push(last.map((date) => addDays(date, 7)));
    }
    const dayCell = (week: readonly Day[], index: number) => {
      const date = week[index] ?? parts.month;
      const isOutside = !sameMonth(date, parts.month);
      const cell = withStyleX(elementOf(h, "td"), dayCellStyles.cell);
      if (isOutside && !hasOutsideDays)
        return parts.cell({ element: cell, date });
      const isDisabled = state.disabled || disabledOf(date, parts.month);
      const isToday = !isOutside && sameDay(date, state.today);
      const isSelected =
        !isOutside && state.selected !== null && sameDay(date, state.selected);
      const isInRange = !isOutside && inRange(state, date);
      const isRangeStart =
        isInRange && state.range !== null && sameDay(date, state.range.start);
      const isRangeEnd =
        isInRange && state.range !== null && sameDay(date, state.range.end);
      const isEndpoint = isSelected || isRangeStart || isRangeEnd;
      // A neighbor breaks the band when it is out of the month, disabled,
      // or out of the range.
      const continues = (other: Day | undefined, inSpan: boolean) =>
        other !== undefined && inSpan && !disabledOf(other, parts.month);
      const prev = week[index - 1];
      const next = week[index + 1];
      const rangeStart =
        isRangeStart ||
        index === 0 ||
        !continues(prev, prev !== undefined && inRange(state, prev));
      const rangeEnd =
        isRangeEnd ||
        index === 6 ||
        !continues(next, next !== undefined && inRange(state, next));
      const showsTodayRing = isToday && !isSelected && !isInRange;
      const showsTodayInRangeRing = isToday && !isSelected && isInRange;
      const label = DATE_LABEL.format(DateTime.toDate(date));
      const dayLabel = isSelected
        ? `${label}, selected`
        : isRangeStart && isRangeEnd
          ? state.anchor === null
            ? `${label}, range start and range end`
            : `${label}, range start`
          : isRangeStart
            ? `${label}, range start`
            : isRangeEnd
              ? `${label}, range end`
              : isInRange
                ? `${label}, in range`
                : label;
      const prevBreaks =
        index === 0 || prev === undefined || disabledOf(prev, parts.month);
      const nextBreaks =
        index === 6 || next === undefined || disabledOf(next, parts.month);
      const day = parts.day({
        element: withStyleX(
          withThemeProps(elementOf(h, "button"), "calendar-day", {
            selected: isEndpoint ? "selected" : undefined,
            today: isToday ? "today" : undefined,
            disabled: isDisabled ? "disabled" : undefined,
            inRange: isInRange ? "in-range" : undefined,
            marker: showsTodayRing
              ? "today-only"
              : showsTodayInRangeRing
                ? "today-in-range"
                : undefined,
          }),
          [
            focusOutlineStyles.focusVisible,
            dayCellStyles.day,
            interactionOverlayStyles.backgroundImage,
            isOutside && dayCellStyles.dayOutside,
            showsTodayRing && dayCellStyles.dayToday,
            showsTodayInRangeRing && dayCellStyles.dayTodayInRange,
            isEndpoint && dayCellStyles.daySelected,
            isDisabled && dayCellStyles.dayDisabled,
          ],
        ),
        date,
      });
      return parts.cell({ element: cell, date }).children(
        isInRange &&
          withStyleX(
            withThemeProps(elementOf(h, "div"), "calendar-range", {
              start: isRangeStart ? "start" : undefined,
              end: isRangeEnd ? "end" : undefined,
            }),
            [
              dayCellStyles.rangeBg,
              rangeStart && dayCellStyles.rangeBgRadiusStart,
              rangeEnd && dayCellStyles.rangeBgRadiusEnd,
              isRangeStart && dayCellStyles.rangeInsetStart,
              isRangeEnd && dayCellStyles.rangeInsetEnd,
            ],
          ),
        state.anchor !== null &&
          !isOutside &&
          withStyleX(
            withThemeProps(elementOf(h, "div"), "calendar-range-preview", {}),
            [
              dayCellStyles.previewBg,
              prevBreaks && dayCellStyles.previewBgRadiusStart,
              nextBreaks && dayCellStyles.previewBgRadiusEnd,
            ],
          ),
        (tabStop === undefined
          ? day
          : day.attr(
              "tabindex",
              !isOutside && sameDay(date, tabStop) ? "0" : "-1",
            )
        )
          .attr("aria-label", dayLabel)
          .children(DAY_NUMBER.format(DateTime.getPartUtc(date, "day"))),
      );
    };
    const rowGroup = elementOf(h, "tbody").attr("role", "rowgroup");
    const row = withStyleX(elementOf(h, "tr"), monthGridStyles.weekRow).attr(
      "role",
      "row",
    );
    const table = elementOf(h, "table");
    return withStyleX(elementOf(h, "div"), monthGridStyles.monthGrid).children(
      parts
        .heading(
          withStyleX(elementOf(h, "span"), visuallyHiddenStyles.visuallyHidden),
        )
        .children(parts.title),
      parts
        .grid(
          withStyleX(opening === undefined ? table : opening.grid(table), [
            monthGridStyles.daysGrid,
            hasWeekNumbers && monthGridStyles.daysGridWithNumbers,
          ]).attr(
            "aria-multiselectable",
            state.mode === "range" ? "true" : undefined,
          ),
        )
        .children(
          withStyleX(elementOf(h, "thead"), monthGridStyles.weekRow)
            .attr("role", "rowgroup")
            .children(
              row.children(
                hasWeekNumbers &&
                  withStyleX(elementOf(h, "th"), [
                    monthGridStyles.dayName,
                    monthGridStyles.weekNumberHeader,
                  ])
                    .attr("role", "columnheader")
                    .children(
                      withStyleX(
                        elementOf(h, "span"),
                        visuallyHiddenStyles.visuallyHidden,
                      ).children(WEEK_FIELD),
                    ),
                ...calendar.weekdays.map((weekday, index) =>
                  calendar
                    .weekday({
                      element: withStyleX(
                        elementOf(h, "th"),
                        monthGridStyles.dayName,
                      ).attr("role", "columnheader"),
                      index,
                    })
                    .children(weekday.short),
                ),
              ),
            ),
          withStyleX(rowGroup, monthGridStyles.weekRow).children(
            ...weeks.map((week) =>
              row
                .key(DateTime.formatIsoDateUtc(week[0] ?? parts.month))
                .children(
                  hasWeekNumbers &&
                    withStyleX(elementOf(h, "th"), monthGridStyles.weekNumber)
                      .attr("role", "rowheader")
                      .attr("scope", "row")
                      .children(DAY_NUMBER.format(isoWeek(week))),
                  ...week.map((_, index) => dayCell(week, index)),
                ),
            ),
          ),
        ),
    );
  };
  return withStyleX(
    withThemeProps(calendar.root(elementOf(h, "div")), "calendar", {
      mode: state.mode,
    }),
    [calendarStyles.calendar, look.xstyle],
  ).children(
    withStyleX(elementOf(h, "div"), calendarStyles.header).children(
      navButton(calendar.previous, "prev"),
      withStyleX(elementOf(h, "span"), calendarStyles.monthYearLabel)
        .attr("aria-hidden", "true")
        .children(calendar.months.map((parts) => parts.title).join(" – ")),
      navButton(calendar.next, "next"),
    ),
    withStyleX(elementOf(h, "div"), calendarStyles.monthsContainer).children(
      ...calendar.months.map(month),
    ),
  );
};

/**
 * A month grid with Astryx's look, over the kit's `Calendar`, or its
 * `RangeCalendar` when `mode` is `range`. The caller holds the value and the
 * month.
 */
export const Calendar = <M>(h: Html.H<M>, options: CalendarProps<M>) => {
  const {
    xstyle,
    hasOutsideDays,
    hasWeekNumbers,
    hasVariableRowCount,
    dateConstraints,
  } = options;
  const look: CalendarLookProps = {
    xstyle,
    hasOutsideDays,
    hasWeekNumbers,
    hasVariableRowCount,
    dateConstraints,
  };
  if (options.mode === "range") {
    const { props, maxRangeSpan, minRangeSpan } = options;
    const spans = { maxRangeSpan, minRangeSpan };
    return HeldRangeCalendar(h, {
      key: options.key,
      props: { ...props, ...spans, dateConstraints },
      onEmit: options.onEmit,
      view: (calendar) =>
        drawCalendar(
          h,
          calendar,
          rangeState(props, calendar.anchor, spans),
          look,
        ),
    });
  }
  const { props } = options;
  const state = singleState(props);
  return KitCalendar.Calendar(h, {
    key: options.key,
    props: {
      ...props,
      firstDayOfWeek: props.firstDayOfWeek ?? 0,
      locale: LOCALE,
      unavailable: unavailableDays(props, state, look),
    },
    onEmit: options.onEmit,
    view: (calendar) => drawCalendar(h, calendar, state, look),
  });
};
