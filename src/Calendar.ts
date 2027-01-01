// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Calendar`: the kit's `Calendar`, or its `RangeCalendar` when
 * `mode` is `range`, with the look of Astryx 0.7.35 `Calendar/Calendar.tsx`.
 *
 * The behavior is the kit's, as `effect/ui/kit/Calendar` and
 * `effect/ui/kit/RangeCalendar` document it. A rule on a range's length is
 * the app's: check the range `Picked` brings and show your own error.
 *
 * The kit supports Gregorian and Persian months through `props.calendar`.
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
import * as Duration from "effect/Duration";
import * as Predicate from "effect/Predicate";
import * as Schema from "effect/Schema";
import * as SchemaGetter from "effect/SchemaGetter";
import * as Html from "effect/ui/html/Html";
import * as KitCalendar from "effect/ui/kit/Calendar";
import * as KitRangeCalendar from "effect/ui/kit/RangeCalendar";
import type * as View from "effect/ui/View";

import { Button } from "./Button.ts";
import { dateMessagesOf } from "./dateMessages.ts";
import { Icon } from "./Icon.ts";
import {
  elementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { calendarOf, LOCALE, localeOf } from "./locale.ts";
import { PressFeedback } from "./pressFeedback.ts";
import { RangeAnnouncement } from "./rangeAnnouncement.ts";
import { visuallyHiddenStyles } from "./VisuallyHidden.ts";

export type CalendarMode = "single" | "range";

const AnnouncingRange = Html.component({
  name: "AstryxAnnouncingRange",
  props: KitRangeCalendar.RangeCalendarProps,
  model: Schema.Struct({
    picked: Schema.NullOr(
      Schema.Struct({
        start: Schema.DateTimeUtc,
        end: Schema.DateTimeUtc,
        occasion: Schema.Number,
      }),
    ),
  }),
  message: KitRangeCalendar.RangeCalendarEvents,
  events: KitRangeCalendar.RangeCalendarEvents,
  restore: false,
}).make({
  init: () => ({ picked: null }),
  update: {
    Picked: ($, event) =>
      $.evolve({
        picked: (previous) => ({
          start: event.start,
          end: event.end,
          occasion: (previous?.occasion ?? 0) + 1,
        }),
      }).emit(event),
    RequestedMonth: ($, event) => $.emit(event),
  },
  parts: (p, { picked }) =>
    p.child(KitRangeCalendar.RangeCalendar, {
      props: p.props,
      onEmit: (event) => event,
      parts: (calendar) => ({ calendar, picked }),
    }),
});

// Copied from Astryx 0.7.35 `Calendar/styles.ts`.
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

// Copied from Astryx 0.7.35 `Calendar/styles.ts`. The grid is the kit's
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

const DISABLED_OUTSIDE = "[data-outside-month]:disabled";
const PICKED = `:is([data-range-start],[data-range-end],[data-selected]:not([data-in-range])):not(${DISABLED_OUTSIDE})`;
const OUTSIDE = `:is(${DISABLED_OUTSIDE},[data-outside-month]:not([data-selected],[data-in-range]))`;
const FAINT = `:is(:disabled,[aria-disabled="true"],${OUTSIDE})`;
const TODAY = ":is([data-today]:not([data-outside-month]))";
const TODAY_ALONE =
  ":is([data-today]:not([data-outside-month],[data-selected],[data-in-range]))";
const TODAY_IN_RANGE =
  ":is([data-today][data-in-range]:not([data-outside-month],[data-range-start],[data-range-end]))";
const IN_RANGE = `:has(~ [data-in-range]:not(${DISABLED_OUTSIDE}))`;

const REFUSED = `:is([data-unavailable],${DISABLED_OUTSIDE})`;
const LIVE_GRID = '[role="grid"]:not([data-disabled])';

const RANGE_START = ":has(~ [data-range-start])";
const ROW_START = "td:first-of-type > *";
const AFTER_EMPTY = "td:empty + td > *";
const AFTER_REFUSED = `td:has(> ${REFUSED}) + td > *`;
const AFTER_DISABLED = `${LIVE_GRID} td:has(> :disabled) + td > *`;
const BAND_START = `:is(${RANGE_START},${ROW_START},${AFTER_EMPTY},${AFTER_REFUSED},${AFTER_DISABLED})`;

const RANGE_END = ":has(~ [data-range-end])";
const ROW_END = "td:last-of-type > *";
const BEFORE_EMPTY = "td:has(+ td:empty) > *";
const BEFORE_REFUSED = `td:has(+ td > ${REFUSED}) > *`;
const BEFORE_DISABLED = `${LIVE_GRID} td:has(+ td > :disabled) > *`;
const BAND_END = `:is(${RANGE_END},${ROW_END},${BEFORE_EMPTY},${BEFORE_REFUSED},${BEFORE_DISABLED})`;

// Copied from Astryx 0.7.35 `Calendar/styles.ts`: `dayCellStyles` and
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
  band: {
    display: { default: "none", [IN_RANGE]: "block" },
    position: "absolute",
    top: BAND_INSET,
    bottom: BAND_INSET,
    insetInlineStart: { default: 0, [BAND_START]: BAND_INSET },
    insetInlineEnd: { default: 0, [BAND_END]: BAND_INSET },
    borderStartStartRadius: {
      default: 0,
      [BAND_START]: radiusVars["--radius-full"],
    },
    borderEndStartRadius: {
      default: 0,
      [BAND_START]: radiusVars["--radius-full"],
    },
    borderStartEndRadius: {
      default: 0,
      [BAND_END]: radiusVars["--radius-full"],
    },
    borderEndEndRadius: { default: 0, [BAND_END]: radiusVars["--radius-full"] },
    backgroundColor: colorVars["--color-accent-muted"],
  },
  bandPreview: {
    backgroundColor: colorVars["--color-overlay-hover"],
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
    color: {
      default: colorVars["--color-text-primary"],
      [OUTSIDE]: colorVars["--color-text-secondary"],
    },
    opacity: { default: 1, [FAINT]: 0.3 },
    boxShadow: {
      default: "none",
      [TODAY]: `inset 0 0 0 1px ${colorVars["--color-border-emphasized"]}`,
    },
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
  dayPicked: {
    forcedColorAdjust: { default: null, [PICKED]: "none" },
    backgroundColor: {
      default: "transparent",
      [PICKED]: {
        default: colorVars["--color-accent"],
        "@media (forced-colors: active)": "Highlight",
      },
    },
    color: {
      default: colorVars["--color-text-primary"],
      [OUTSIDE]: colorVars["--color-text-secondary"],
      [PICKED]: {
        default: colorVars["--color-on-accent"],
        "@media (forced-colors: active)": "HighlightText",
      },
    },
    boxShadow: {
      default: "none",
      [TODAY_ALONE]: `inset 0 0 0 1px ${colorVars["--color-border-emphasized"]}`,
      [TODAY_IN_RANGE]: `inset 0 0 0 1px ${colorVars["--color-text-primary"]}`,
    },
  },
});

/** A day's date, normalized to midnight UTC as the kit's are. */
type Day = DateTime.Utc;

const addDays = (date: Day, days: number): Day => DateTime.add(date, { days });

const WEEK_FIELD = "week";

/** The ISO 8601 week of the row, numbered by its Thursday. */
const isoWeek = (week: readonly Day[]): number => {
  const first = week[0] ?? DateTime.makeUnsafe(0);
  const weekday = DateTime.getPartUtc(first, "weekDay");
  const thursday = addDays(first, (4 - weekday + 7) % 7);
  const { days } = DateTime.distance(
    DateTime.startOf(thursday, "year"),
    thursday,
  ).pipe(Duration.parts);
  return Math.floor(days / 7) + 1;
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
  "root" | "previous" | "next" | "weekday" | "weekdays" | "dayNumber" | "months"
> & {
  /** A range's first press, on the kit's `RangeCalendar` alone. */
  readonly anchor?: DateTime.Utc | null;
};

/**
 * The kit's calendar props without the scoped locale and the unavailable
 * dates derived from `dateConstraints`.
 */
export type CalendarKitProps = Omit<
  KitCalendar.CalendarProps,
  "locale" | "unavailable"
>;
/** The kit's `RangeCalendar` props, without the ones `CalendarKitProps` drops. */
export type RangeCalendarKitProps = Omit<
  KitRangeCalendar.RangeCalendarProps,
  "locale" | "unavailable"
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
}

export type CalendarProps<M> = CalendarLookProps &
  (CalendarSingleProps<M> | CalendarRangeProps<M>);

/** Every Astryx prop the port takes, for `src/props.test.ts`. */
export type CalendarAstryxProps = CalendarLookProps & {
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
  minRangeSpan: {
    rule: "kit-owns-it",
    reason: "The app checks the range `Picked` brings.",
  },
  maxRangeSpan: {
    rule: "kit-owns-it",
    reason: "The app checks the range `Picked` brings.",
  },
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
    rule: "kit-owns-it",
    reason: "The kit's `props.calendar` supports Gregorian and Persian months.",
  },
} satisfies OmittedProps;

const ROWS = 6;
const persianDay = new Intl.DateTimeFormat(LOCALE, {
  calendar: "persian",
  day: "numeric",
  timeZone: "UTC",
});

/**
 * The days `dateConstraints` refuses, for the kit's `unavailable`, among all
 * the months' rows can show: up to six days before the first month, and six
 * rows from the last one's start.
 */
export const unavailableDays = (
  {
    month,
    months = 1,
    calendar,
  }: Pick<CalendarKitProps, "month" | "months" | "calendar">,
  dateConstraints: CalendarLookProps["dateConstraints"] = [],
): readonly Day[] => {
  if (dateConstraints.length === 0) return [];
  const day = DateTime.removeTime(month);
  const monthStart =
    calendar === "persian"
      ? addDays(day, 1 - Number(DateTime.formatIntl(day, persianDay)))
      : DateTime.startOf(day, "month");
  const first = addDays(monthStart, -6);
  return Array.from({ length: 31 * (months - 1) + 6 + ROWS * 7 }, (_, index) =>
    addDays(first, index),
  ).filter((date) => dateConstraints.some((allows) => !allows(date)));
};

/**
 * Draws the kit's calendar parts with Astryx's look: the header with its
 * month buttons and title, and each month's grid. `DateInput` draws its
 * popup's calendar with it.
 */
export const drawCalendar = <M>(
  h: Html.H<M>,
  calendar: CalendarGridParts<M>,
  look: Omit<CalendarLookProps, "dateConstraints"> = {},
  /**
   * A popup's `initialFocus` part. The popup opens on its first Tab stop, and
   * at `min` the kit's `previous` stays one, so this marks `next` then, or else
   * the tab day.
   */
  initialFocus?: View.Part<string, []>,
  announcement?: View.Content<M>,
) => {
  const { anchor } = calendar;
  const messages = dateMessagesOf(h);
  const isPreviewing = anchor !== undefined && anchor !== null;
  const hasOutsideDays = look.hasOutsideDays !== false;
  const hasWeekNumbers = look.hasWeekNumbers === true;
  const previous = calendar.previous(elementOf(h, "button"));
  const next = calendar.next(elementOf(h, "button"));
  const isAtBound = (element: typeof previous) =>
    element.elementAttrs["aria-disabled"] === "true";
  const opening =
    initialFocus !== undefined && isAtBound(previous)
      ? initialFocus
      : undefined;
  const nextFocus = isAtBound(next) ? undefined : opening;
  const dayFocus = isAtBound(next) ? opening : undefined;
  const navButton = (element: typeof previous, nav: "prev" | "next") =>
    Button(h, {
      label: nav === "prev" ? messages.previousMonth : messages.nextMonth,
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
      element: withThemeProps(element, "calendar-nav", { nav }),
    });
  const month = (parts: CalendarGridParts<M>["months"][number]) => {
    const weeks = [...parts.weeks];
    while (look.hasVariableRowCount !== true && weeks.length < ROWS) {
      const last = weeks.at(-1) ?? [];
      weeks.push(last.map((date) => addDays(date, 7)));
    }
    const dayCell = (date: Day) => {
      const cell = parts.cell({
        element: withStyleX(elementOf(h, "td"), dayCellStyles.cell),
        date,
      });
      const isPicked = !isPreviewing || DateTime.Equivalence(date, anchor);
      const day = parts.day({
        element: withStyleX(
          withThemeProps(elementOf(h, "button"), "calendar-day", {}),
          [
            focusOutlineStyles.focusVisible,
            dayCellStyles.day,
            interactionOverlayStyles.backgroundImage,
            isPicked && dayCellStyles.dayPicked,
          ],
        ).onMount(PressFeedback()),
        date,
      });
      const has = (name: string) => day.elementAttrs[name] !== undefined;
      if (!hasOutsideDays && has("data-outside-month")) return cell;
      const isInRange = isPicked && has("data-in-range");
      const isEnd =
        isPicked &&
        (has("data-range-start") ||
          has("data-range-end") ||
          (has("data-selected") && !isInRange));
      return cell.children(
        anchor !== undefined &&
          withStyleX(
            withThemeProps(
              elementOf(h, "div"),
              isPreviewing ? "calendar-range-preview" : "calendar-range",
              {},
            ),
            [dayCellStyles.band, isPreviewing && dayCellStyles.bandPreview],
          ),
        (
          (day.elementAttrs.tabindex === "0" ? dayFocus?.(day) : undefined) ??
          day
        )
          // The theme matches these values, where the kit's are empty.
          .attrs({
            ...(isEnd && { "data-selected": "selected" }),
            ...(isInRange && { "data-in-range": "in-range" }),
          })
          .children(calendar.dayNumber(date)),
      );
    };
    const rowGroup = elementOf(h, "tbody").attr("role", "rowgroup");
    const row = withStyleX(elementOf(h, "tr"), monthGridStyles.weekRow).attr(
      "role",
      "row",
    );
    return withStyleX(elementOf(h, "div"), monthGridStyles.monthGrid).children(
      parts
        .heading(
          withStyleX(elementOf(h, "span"), visuallyHiddenStyles.visuallyHidden),
        )
        .children(parts.title),
      parts
        .grid(
          withStyleX(elementOf(h, "table"), [
            monthGridStyles.daysGrid,
            hasWeekNumbers && monthGridStyles.daysGridWithNumbers,
          ]),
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
                      .children(isoWeek(week).toLocaleString(localeOf(h))),
                  ...week.map(dayCell),
                ),
            ),
          ),
        ),
    );
  };
  return withStyleX(
    withThemeProps(calendar.root(elementOf(h, "div")), "calendar", {
      mode: anchor === undefined ? "single" : "range",
    }),
    [calendarStyles.calendar, look.xstyle],
  ).children(
    withStyleX(elementOf(h, "div"), calendarStyles.header).children(
      navButton(previous, "prev"),
      withStyleX(elementOf(h, "span"), calendarStyles.monthYearLabel)
        .attr("aria-hidden", "true")
        .children(calendar.months.map((parts) => parts.title).join(" – ")),
      navButton(nextFocus?.(next) ?? next, "next"),
    ),
    withStyleX(elementOf(h, "div"), calendarStyles.monthsContainer).children(
      ...calendar.months.map(month),
    ),
    announcement,
  );
};

/**
 * A month grid with Astryx's look, over the kit's `Calendar`, or its
 * `RangeCalendar` when `mode` is `range`. The caller holds the value and the
 * month.
 */
export const Calendar = <M>(h: Html.H<M>, options: CalendarProps<M>) => {
  const calendar =
    options.props.calendar ??
    (calendarOf(h) === "persian" ? "persian" : "gregory");
  const grid = {
    calendar,
    firstDayOfWeek:
      options.props.firstDayOfWeek ?? (calendar === "persian" ? undefined : 0),
    locale: localeOf(h),
    unavailable: unavailableDays(
      { ...options.props, calendar },
      options.dateConstraints,
    ),
  };
  return options.mode === "range"
    ? AnnouncingRange(h, {
        key: options.key,
        props: { ...options.props, ...grid },
        onEmit: options.onEmit,
        view: (parts) =>
          drawCalendar(
            h,
            parts.calendar,
            options,
            undefined,
            RangeAnnouncement(h, {
              anchor: parts.calendar.anchor,
              value: options.props.value,
              picked: parts.picked,
              calendar,
            }),
          ),
      })
    : KitCalendar.Calendar(h, {
        key: options.key,
        props: { ...options.props, ...grid },
        onEmit: options.onEmit,
        view: (calendar) => drawCalendar(h, calendar, options),
      });
};
