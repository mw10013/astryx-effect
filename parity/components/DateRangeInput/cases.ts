import type { DateRangeInputLookProps } from "#astryx-effect/DateRangeInput.ts";
import type { Case, CaseState, Node } from "#parity/cases.ts";
import {
  ringRoom,
  TEXT_INPUT_STATUS_VARIANTS,
  TEXT_INPUT_STATUSES,
  vstack,
  W,
} from "#parity/shared/cases.ts";

/** A range written as ISO days, so both sides read the same ones. */
export interface RangeSpec {
  readonly start: string;
  readonly end: string;
}

/**
 * A date range field, its dates written as ISO days. Every date is in 2025,
 * so the machine's today is never in view.
 */
export type DateRangeInputSpec = Omit<
  DateRangeInputLookProps,
  "containerXstyle" | "controlXstyle" | "dateConstraints" | "presets"
> & {
  readonly value?: RangeSpec | undefined;
  readonly min?: string | undefined;
  readonly max?: string | undefined;
  readonly isDisabled?: boolean | undefined;
  readonly numberOfMonths?: 1 | 2 | undefined;
  readonly presets?: readonly (RangeSpec & { readonly label: string })[];
  /** An error status, the kit's `invalid` and `error` on the port. */
  readonly error?: string | undefined;
  /** The calendar's first column, Sunday (`0`) by default. */
  readonly weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6 | undefined;
  /** `weekdays` refuses Saturdays and Sundays, on both sides. */
  readonly dateConstraints?: "weekdays" | undefined;
};

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly DateRangeInput: {
      readonly props: DateRangeInputSpec;
      readonly children: readonly [];
    };
  }
}

/** The day the port's `today` is, after every date a case shows. */
export const TODAY = "2026-01-01";

const LABEL = "Trip dates";

const dateRangeInput = (spec: Partial<DateRangeInputSpec> = {}): Node => ({
  component: "DateRangeInput",
  props: { label: LABEL, ...spec },
  children: [],
});

const SIZES = ["sm", "md", "lg"] as const;
const VALUE = { start: "2025-06-10", end: "2025-06-19" } as const;

/**
 * The popover opens on June 2025, the first month `min` and `max` hold, as
 * both sides open a field with no value. Its first Tab stop is the first
 * enabled control: the first preset, or the first month's tab day when June
 * is `min` and the previous button is off.
 */
const JUNE = { min: "2025-06-01", max: "2025-06-30" } as const;
const SUMMER = { min: "2025-06-01", max: "2025-07-31" } as const;
const PRESETS = [
  { label: "First week", start: "2025-06-01", end: "2025-06-07" },
  { label: "Second week", start: "2025-06-08", end: "2025-06-14" },
  { label: "Whole June", start: "2025-06-01", end: "2025-06-30" },
  { label: "August", start: "2025-08-01", end: "2025-08-31" },
] as const;
const open = (name: string): CaseState => ({
  pseudo: "focus-visible",
  target: `${LABEL}: ${name}`,
  key: "Enter",
  opensPopover: true,
});
const OPEN = open("Select date range");
const openRoom = (child: Node): Node =>
  vstack({ padding: 2, hAlign: "start", minHeight: 420 }, child);

export const cases: readonly Case[] = [
  ...SIZES.map((size) => ({
    id: `date-range-input-size-${size}`,
    width: W,
    node: dateRangeInput({ size }),
  })),
  {
    id: "date-range-input-value",
    width: W,
    node: dateRangeInput({ value: VALUE }),
  },
  {
    id: "date-range-input-no-clear",
    width: W,
    node: dateRangeInput({ value: VALUE, hasClear: false }),
  },
  {
    id: "date-range-input-placeholder",
    width: W,
    node: dateRangeInput({ placeholder: "Pick the trip" }),
  },
  ...TEXT_INPUT_STATUS_VARIANTS.flatMap((statusVariant) =>
    TEXT_INPUT_STATUSES.map((type) => ({
      id: `date-range-input-status-${statusVariant}-${type}`,
      width: W,
      node: dateRangeInput({
        ...(type === "error"
          ? { error: `The ${type} message` }
          : { status: { type, message: `The ${type} message` } }),
        statusVariant,
      }),
    })),
  ),
  {
    id: "date-range-input-description",
    width: W,
    node: dateRangeInput({ description: "The days away" }),
  },
  {
    id: "date-range-input-required",
    width: W,
    node: dateRangeInput({ isRequired: true }),
  },
  {
    id: "date-range-input-optional",
    width: W,
    node: dateRangeInput({ isOptional: true }),
  },
  {
    id: "date-range-input-label-hidden",
    width: W,
    node: dateRangeInput({ isLabelHidden: true }),
  },
  {
    id: "date-range-input-disabled",
    width: W,
    node: dateRangeInput({ isDisabled: true, value: VALUE }),
  },
  {
    id: "date-range-input-loading",
    width: W,
    node: dateRangeInput({ isLoading: true }),
  },
  {
    id: "date-range-input-width",
    width: W,
    node: dateRangeInput({ width: 220 }),
  },
  {
    id: "date-range-input-focus-visible",
    width: W,
    node: ringRoom(dateRangeInput()),
    state: { pseudo: "focus-visible", target: `${LABEL}: Select date range` },
  },
  {
    id: "date-range-input-hover",
    width: W,
    node: ringRoom(dateRangeInput()),
    state: { pseudo: "hover", target: `${LABEL}: Select date range` },
  },
  {
    id: "date-range-input-open",
    width: 720,
    node: openRoom(dateRangeInput(SUMMER)),
    state: OPEN,
  },
  {
    id: "date-range-input-open-one-month",
    width: W,
    node: openRoom(dateRangeInput({ ...JUNE, numberOfMonths: 1 })),
    state: OPEN,
  },
  {
    id: "date-range-input-open-value",
    width: 720,
    node: openRoom(dateRangeInput({ ...SUMMER, value: VALUE })),
    // The kit's calendar takes Tab at the range's start, where Astryx's
    // takes it at the month's first day; both then focus the start.
    state: {
      ...open("Jun 10, 2025 – Jun 19, 2025"),
      focusInside: "Tuesday, June 10, 2025, range start",
    },
  },
  {
    id: "date-range-input-open-presets",
    width: 880,
    node: openRoom(
      dateRangeInput({
        ...SUMMER,
        value: { start: "2025-06-08", end: "2025-06-14" },
        presets: PRESETS,
      }),
    ),
    state: open("Jun 8, 2025 – Jun 14, 2025"),
  },
  {
    id: "date-range-input-open-week-starts-monday",
    width: W,
    node: openRoom(
      dateRangeInput({ ...JUNE, numberOfMonths: 1, weekStartsOn: 1 }),
    ),
    state: OPEN,
  },
  {
    // From Monday the 2nd, so both open on that first day the rule allows:
    // the kit's calendar still focuses a refused first day, where Astryx's
    // moves to the first one it allows.
    id: "date-range-input-open-date-constraints",
    width: W,
    node: openRoom(
      dateRangeInput({
        ...JUNE,
        min: "2025-06-02",
        numberOfMonths: 1,
        dateConstraints: "weekdays",
      }),
    ),
    state: OPEN,
  },
  {
    id: "date-range-input-open-spans",
    width: 720,
    node: openRoom(
      dateRangeInput({ ...SUMMER, minRangeSpan: 2, maxRangeSpan: 7 }),
    ),
    state: OPEN,
  },
  {
    // The field low in the viewport: the calendar fits below but ends within
    // Astryx's 16px gutter from the viewport's bottom, so Astryx flips it
    // above.
    id: "date-range-input-open-flip",
    width: W,
    node: vstack(
      { padding: 2, hAlign: "start" },
      vstack({ height: 418 }),
      dateRangeInput({ ...JUNE, numberOfMonths: 1 }),
    ),
    state: OPEN,
  },
];
