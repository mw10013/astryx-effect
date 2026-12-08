import type { DateTimeInputLookProps } from "#astryx-effect/DateTimeInput.ts";
import type { Case, CaseState, Node } from "#parity/cases.ts";
import { ringRoom, TEXT_INPUT_STATUSES, vstack } from "#parity/shared/cases.ts";

/**
 * A date and time field, its values written as ISO wall-clock strings so
 * both sides read the same ones. Every date is in 2025, so the machine's
 * today is never in view.
 */
export type DateTimeInputSpec = Omit<
  DateTimeInputLookProps,
  "containerXstyle" | "controlXstyle" | "dateConstraints"
> & {
  readonly value?: string | undefined;
  readonly min?: string | undefined;
  readonly max?: string | undefined;
  readonly isDisabled?: boolean | undefined;
  readonly hasSeconds?: boolean | undefined;
  readonly hourFormat?: "12h" | "24h" | undefined;
  readonly numberOfMonths?: 1 | 2 | undefined;
  /** An error status, the kit's `invalid` and `error` on the port. */
  readonly error?: string | undefined;
  /** The calendar's first column, Sunday (`0`) by default. */
  readonly weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6 | undefined;
  /** `weekdays` refuses Saturdays and Sundays, on both sides. */
  readonly dateConstraints?: "weekdays" | undefined;
};

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly DateTimeInput: {
      readonly props: DateTimeInputSpec;
      readonly children: readonly [];
    };
  }
}

/** The day the port's `today` is, after every date a case shows. */
export const TODAY = "2026-01-01";

const LABEL = "Starts";
/** Wide enough for both boxes on one row. */
const WIDE = 480;

const dateTimeInput = (spec: Partial<DateTimeInputSpec> = {}): Node => ({
  component: "DateTimeInput",
  props: { label: LABEL, ...spec },
  children: [],
});

const SIZES = ["sm", "md", "lg"] as const;

// The kit's `DateField` shows the numeric date, where Astryx's field shows
// its long format.
const NUMERIC_TEXT = {
  reason:
    "The kit's DateField shows the locale's numeric date, 6/18/2025, where Astryx's field shows its long format, June 18, 2025",
};

const JUNE = { min: "2025-06-01T00:00", max: "2025-06-30T23:59" } as const;
const OPEN: CaseState = {
  pseudo: "focus-visible",
  target: "Open calendar",
  key: "Enter",
  opensPopover: true,
};

export const cases: readonly Case[] = [
  ...SIZES.map((size) => ({
    id: `date-time-input-size-${size}`,
    width: WIDE,
    node: dateTimeInput({ size }),
  })),
  {
    id: "date-time-input-value",
    width: WIDE,
    node: dateTimeInput({ value: "2025-06-18T14:30" }),
    expectedDiff: NUMERIC_TEXT,
  },
  {
    id: "date-time-input-value-24h-seconds",
    width: WIDE,
    node: dateTimeInput({
      value: "2025-06-18T14:30:15",
      hourFormat: "24h",
      hasSeconds: true,
    }),
    expectedDiff: NUMERIC_TEXT,
  },
  {
    id: "date-time-input-clear",
    width: WIDE,
    node: dateTimeInput({ value: "2025-06-18T09:05", hasClear: true }),
    expectedDiff: NUMERIC_TEXT,
  },
  {
    id: "date-time-input-placeholders",
    width: WIDE,
    node: dateTimeInput({
      placeholder: "Pick a day",
      timePlaceholder: "Pick a time",
    }),
  },
  ...TEXT_INPUT_STATUSES.map((type) => ({
    id: `date-time-input-status-${type}`,
    width: WIDE,
    node: dateTimeInput(
      type === "error"
        ? { error: `The ${type} message` }
        : { status: { type, message: `The ${type} message` } },
    ),
  })),
  {
    id: "date-time-input-description",
    width: WIDE,
    node: dateTimeInput({ description: "When the meeting starts" }),
  },
  {
    id: "date-time-input-required",
    width: WIDE,
    node: dateTimeInput({ isRequired: true }),
  },
  {
    id: "date-time-input-optional",
    width: WIDE,
    node: dateTimeInput({ isOptional: true }),
  },
  {
    id: "date-time-input-label-hidden",
    width: WIDE,
    node: dateTimeInput({ isLabelHidden: true }),
  },
  {
    id: "date-time-input-disabled",
    width: WIDE,
    node: dateTimeInput({ isDisabled: true }),
  },
  {
    id: "date-time-input-loading",
    width: WIDE,
    node: dateTimeInput({ isLoading: true }),
  },
  {
    id: "date-time-input-wrapped",
    width: WIDE,
    node: dateTimeInput({ width: 300 }),
  },
  {
    id: "date-time-input-date-focus-visible",
    width: WIDE,
    node: ringRoom(dateTimeInput()),
    state: { pseudo: "focus-visible", target: LABEL },
  },
  {
    id: "date-time-input-time-focus-visible",
    width: WIDE,
    node: ringRoom(dateTimeInput()),
    state: { pseudo: "focus-visible", target: `${LABEL} time` },
  },
  {
    id: "date-time-input-button-focus-visible",
    width: WIDE,
    node: ringRoom(dateTimeInput()),
    state: { pseudo: "focus-visible", target: "Open calendar" },
  },
  {
    id: "date-time-input-hover",
    width: WIDE,
    node: ringRoom(dateTimeInput()),
    state: { pseudo: "hover", target: LABEL },
  },
  {
    id: "date-time-input-open",
    width: WIDE,
    node: vstack(
      { padding: 2, hAlign: "start", minHeight: 420 },
      dateTimeInput(JUNE),
    ),
    state: OPEN,
  },
  {
    id: "date-time-input-open-week-starts-monday",
    width: WIDE,
    node: vstack(
      { padding: 2, hAlign: "start", minHeight: 420 },
      dateTimeInput({ ...JUNE, weekStartsOn: 1 }),
    ),
    state: OPEN,
  },
  {
    // From Monday the 2nd, so both open on that first day the rule allows:
    // the kit's calendar still focuses a refused first day, where Astryx's
    // moves to the first one it allows.
    id: "date-time-input-open-date-constraints",
    width: WIDE,
    node: vstack(
      { padding: 2, hAlign: "start", minHeight: 420 },
      dateTimeInput({
        ...JUNE,
        min: "2025-06-02T00:00",
        dateConstraints: "weekdays",
      }),
    ),
    state: OPEN,
  },
  {
    id: "date-time-input-open-two-months",
    width: 640,
    node: vstack(
      { padding: 2, hAlign: "start", minHeight: 420 },
      dateTimeInput({ ...JUNE, numberOfMonths: 2 }),
    ),
    state: OPEN,
  },
  {
    id: "date-time-input-time-label",
    width: WIDE,
    node: ringRoom(dateTimeInput({ timeLabel: "Start time" })),
    state: { pseudo: "focus-visible", target: "Start time" },
  },
  {
    id: "date-time-input-time-increment",
    width: WIDE,
    node: dateTimeInput({ value: "2025-06-18T14:30", timeIncrement: 15 }),
    expectedDiff: NUMERIC_TEXT,
  },
  {
    id: "date-time-input-value-12h",
    width: WIDE,
    node: dateTimeInput({ value: "2025-06-18T14:30", hourFormat: "12h" }),
    expectedDiff: NUMERIC_TEXT,
  },
  {
    id: "date-time-input-disabled-value",
    width: WIDE,
    node: dateTimeInput({ value: "2025-06-18T14:30", isDisabled: true }),
    expectedDiff: NUMERIC_TEXT,
  },
  {
    // The field low in the viewport: the calendar fits below but ends within
    // Astryx's 16px gutter from the viewport's bottom, so Astryx flips it
    // above.
    id: "date-time-input-open-flip",
    width: WIDE,
    node: vstack(
      { padding: 2, hAlign: "start" },
      vstack({ height: 418 }),
      dateTimeInput({ ...JUNE, weekStartsOn: 1 }),
    ),
    state: OPEN,
  },
];
