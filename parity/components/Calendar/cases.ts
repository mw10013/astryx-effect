import type { Case, Node } from "#parity/cases.ts";
import { ringRoom } from "#parity/shared/cases.ts";

/**
 * A calendar, its dates written as ISO days so both sides read the same
 * ones. Every month shown is in 2025, so the machine's today is never in
 * view: Astryx reads today from the clock, and the port from `today`.
 */
export interface CalendarSpec {
  readonly mode?: "single" | "range" | undefined;
  readonly value?:
    | string
    | { readonly start: string; readonly end: string }
    | undefined;
  /** A day of the first month shown. */
  readonly month: string;
  readonly numberOfMonths?: 1 | 2 | undefined;
  readonly min?: string | undefined;
  readonly max?: string | undefined;
  readonly weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6 | undefined;
  readonly hasOutsideDays?: boolean | undefined;
  readonly hasWeekNumbers?: boolean | undefined;
  readonly hasVariableRowCount?: boolean | undefined;
  /** A constraint that refuses Saturdays and Sundays. */
  readonly isWeekdaysOnly?: boolean | undefined;
  readonly maxRangeSpan?: number | undefined;
  readonly minRangeSpan?: number | undefined;
}

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly Calendar: {
      readonly props: CalendarSpec;
      readonly children: readonly [];
    };
  }
}

/** The day after the last one any case shows, standing in for today. */
export const TODAY = "2026-01-01";

const calendar = (spec: Partial<CalendarSpec> = {}): Node => ({
  component: "Calendar",
  props: { month: "2025-06-01", ...spec },
  children: [],
});

const W = 360;

export const cases: readonly Case[] = [
  { id: "calendar-default", width: W, node: calendar() },
  {
    id: "calendar-selected",
    width: W,
    node: calendar({ value: "2025-06-18" }),
  },
  {
    // July 2025 needs five rows; Astryx draws six unless told otherwise.
    id: "calendar-six-rows",
    width: W,
    node: calendar({ month: "2025-07-01" }),
  },
  {
    id: "calendar-variable-rows",
    width: W,
    node: calendar({ month: "2025-07-01", hasVariableRowCount: true }),
  },
  {
    id: "calendar-no-outside-days",
    width: W,
    node: calendar({ hasOutsideDays: false }),
  },
  {
    id: "calendar-week-numbers",
    width: W,
    node: calendar({ hasWeekNumbers: true }),
  },
  {
    id: "calendar-week-starts-monday",
    width: W,
    node: calendar({ weekStartsOn: 1 }),
  },
  ...([0, 6] as const).map((weekStartsOn) => ({
    id: `calendar-week-starts-${String(weekStartsOn)}`,
    width: W,
    node: calendar({ weekStartsOn }),
  })),
  {
    // The month buttons disable at the bounds, and the days past them dim.
    id: "calendar-min-max",
    width: W,
    node: calendar({ min: "2025-06-05", max: "2025-06-24" }),
  },
  {
    id: "calendar-constraints",
    width: W,
    node: calendar({ isWeekdaysOnly: true, value: "2025-06-18" }),
  },
  {
    id: "calendar-two-months",
    width: 640,
    node: calendar({ numberOfMonths: 2 }),
  },
  {
    id: "calendar-range",
    width: W,
    node: calendar({
      mode: "range",
      value: { start: "2025-06-10", end: "2025-06-19" },
    }),
  },
  {
    // A disabled day inside the range breaks its band.
    id: "calendar-range-constraints",
    width: W,
    node: calendar({
      mode: "range",
      isWeekdaysOnly: true,
      value: { start: "2025-06-10", end: "2025-06-19" },
    }),
  },
  {
    id: "calendar-range-one-day",
    width: W,
    node: calendar({
      mode: "range",
      value: { start: "2025-06-12", end: "2025-06-12" },
    }),
  },
  {
    id: "calendar-range-two-months",
    width: 640,
    node: calendar({
      mode: "range",
      numberOfMonths: 2,
      value: { start: "2025-06-24", end: "2025-07-08" },
    }),
  },
  {
    // A range's first press: its day draws as the start, the committed
    // range gives way, and the days past the span dim.
    id: "calendar-range-in-progress",
    width: W,
    node: ringRoom(
      calendar({
        mode: "range",
        maxRangeSpan: 7,
        value: { start: "2025-06-02", end: "2025-06-04" },
      }),
    ),
    state: {
      pseudo: "focus-visible",
      target: "Wednesday, June 18, 2025",
      key: "Enter",
    },
  },
  {
    // A range's first press with a minimum span: the days too near the
    // start dim.
    id: "calendar-range-min-span",
    width: W,
    node: ringRoom(calendar({ mode: "range", minRangeSpan: 4 })),
    state: {
      pseudo: "focus-visible",
      target: "Wednesday, June 18, 2025",
      key: "Enter",
    },
  },
  {
    id: "calendar-day-hover",
    width: W,
    node: calendar({ value: "2025-06-18" }),
    state: { pseudo: "hover", target: "Thursday, June 12, 2025" },
  },
  {
    id: "calendar-day-focus-visible",
    width: W,
    node: ringRoom(calendar({ value: "2025-06-18" })),
    state: {
      pseudo: "focus-visible",
      target: "Wednesday, June 18, 2025, selected",
    },
  },
  {
    id: "calendar-day-active",
    width: W,
    node: calendar({ value: "2025-06-18" }),
    state: { pseudo: "active", target: "Thursday, June 12, 2025" },
  },
  {
    id: "calendar-nav-hover",
    width: W,
    node: calendar(),
    state: { pseudo: "hover", target: "Next month" },
  },
  {
    id: "calendar-nav-focus-visible",
    width: W,
    node: ringRoom(calendar()),
    state: { pseudo: "focus-visible", target: "Previous month" },
  },
];
