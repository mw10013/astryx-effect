import type { DateInputLookProps } from "#astryx-effect/DateInput.ts";
import type { Case, CaseState, Node } from "#parity/cases.ts";
import {
  ringRoom,
  TEXT_INPUT_STATUS_VARIANTS,
  TEXT_INPUT_STATUSES,
  vstack,
  W,
} from "#parity/shared/cases.ts";

/**
 * A date field, its dates written as ISO days so both sides read the same
 * ones. Every date is in 2025, so the machine's today is never in view.
 */
export type DateInputSpec = Omit<
  DateInputLookProps,
  "containerXstyle" | "controlXstyle" | "dateConstraints"
> & {
  readonly value?: string | undefined;
  readonly min?: string | undefined;
  readonly max?: string | undefined;
  readonly isDisabled?: boolean | undefined;
  readonly numberOfMonths?: 1 | 2 | undefined;
  readonly astryxFormat?: "numeric" | undefined;
  /** An error status, the kit's `invalid` and `error` on the port. */
  readonly error?: string | undefined;
  /** The calendar's first column, Sunday (`0`) by default. */
  readonly weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6 | undefined;
  /** `weekdays` refuses Saturdays and Sundays, on both sides. */
  readonly dateConstraints?: "weekdays" | undefined;
};

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly DateInput: {
      readonly props: DateInputSpec;
      readonly children: readonly [];
    };
  }
}

/** The day the port's `today` is, after every date a case shows. */
export const TODAY = "2026-01-01";

const dateInput = (spec: Partial<DateInputSpec> = {}): Node => ({
  component: "DateInput",
  props: { label: "Start date", ...spec },
  children: [],
});

const SIZES = ["sm", "md", "lg"] as const;

// The kit's `DateField` shows the numeric date, where Astryx's field shows
// its long format.
const NUMERIC_TEXT = {
  reason:
    "The kit's DateField shows the locale's numeric date, 6/18/2025, where Astryx's field shows its long format, June 18, 2025",
};

/**
 * The popover opens on June 2025, the window `min` and `max` hold, with its
 * first day focused, as both sides open a field with no value.
 */
const JUNE = { min: "2025-06-01", max: "2025-06-30" } as const;
const OPEN: CaseState = {
  pseudo: "focus-visible",
  target: "Open calendar",
  key: "Enter",
  opensPopover: true,
};
const openRoom = (child: Node): Node =>
  vstack({ padding: 2, hAlign: "start", minHeight: 420 }, child);

export const cases: readonly Case[] = [
  ...SIZES.map((size) => ({
    id: `date-input-size-${size}`,
    width: W,
    node: dateInput({ size }),
  })),
  {
    id: "date-input-value",
    width: W,
    node: dateInput({ value: "2025-06-18" }),
    expectedDiff: NUMERIC_TEXT,
  },
  {
    id: "date-input-clear",
    width: W,
    node: dateInput({ value: "2025-06-18", hasClear: true }),
    expectedDiff: NUMERIC_TEXT,
  },
  {
    id: "date-input-placeholder",
    width: W,
    node: dateInput({ placeholder: "Pick the first day" }),
  },
  ...TEXT_INPUT_STATUS_VARIANTS.flatMap((statusVariant) =>
    TEXT_INPUT_STATUSES.map((type) => ({
      id: `date-input-status-${statusVariant}-${type}`,
      width: W,
      node: dateInput({
        ...(type === "error"
          ? { error: `The ${type} message` }
          : { status: { type, message: `The ${type} message` } }),
        statusVariant,
      }),
    })),
  ),
  {
    id: "date-input-description",
    width: W,
    node: dateInput({ description: "The first day of the trip" }),
  },
  {
    id: "date-input-required",
    width: W,
    node: dateInput({ isRequired: true }),
  },
  {
    id: "date-input-optional",
    width: W,
    node: dateInput({ isOptional: true }),
  },
  {
    id: "date-input-label-hidden",
    width: W,
    node: dateInput({ isLabelHidden: true }),
  },
  {
    id: "date-input-disabled",
    width: W,
    node: dateInput({ isDisabled: true }),
  },
  { id: "date-input-loading", width: W, node: dateInput({ isLoading: true }) },
  { id: "date-input-width", width: W, node: dateInput({ width: 220 }) },
  {
    id: "date-input-input-focus-visible",
    width: W,
    node: ringRoom(dateInput()),
    state: { pseudo: "focus-visible", target: "Start date" },
  },
  {
    id: "date-input-button-focus-visible",
    width: W,
    node: ringRoom(dateInput()),
    state: { pseudo: "focus-visible", target: "Open calendar" },
  },
  {
    id: "date-input-hover",
    width: W,
    node: ringRoom(dateInput()),
    state: { pseudo: "hover", target: "Start date" },
  },
  {
    id: "date-input-open",
    width: W,
    node: openRoom(dateInput(JUNE)),
    state: OPEN,
  },
  {
    id: "date-input-open-value",
    width: W,
    node: openRoom(
      dateInput({ ...JUNE, value: "2025-06-18", astryxFormat: "numeric" }),
    ),
    state: OPEN,
  },
  {
    id: "date-input-open-two-months",
    width: 640,
    node: openRoom(dateInput({ ...JUNE, numberOfMonths: 2 })),
    state: OPEN,
  },
  {
    id: "date-input-open-error",
    width: W,
    node: openRoom(dateInput({ ...JUNE, error: "Pick a day in June" })),
    state: OPEN,
  },
  {
    id: "date-input-open-week-starts-monday",
    width: W,
    node: openRoom(dateInput({ ...JUNE, weekStartsOn: 1 })),
    state: OPEN,
  },
  {
    id: "date-input-open-date-constraints",
    width: W,
    node: openRoom(
      dateInput({ ...JUNE, min: "2025-06-01", dateConstraints: "weekdays" }),
    ),
    state: OPEN,
  },
  ...(["hover", "focus-visible"] as const).map((pseudo) => ({
    id: `date-input-clear-${pseudo}`,
    width: W,
    node: ringRoom(dateInput({ value: "2025-06-18", hasClear: true })),
    state: { pseudo, target: "Clear Start date" },
    expectedDiff: NUMERIC_TEXT,
  })),
  {
    // The field low in the viewport: the calendar fits below but ends within
    // Astryx's 16px gutter from the viewport's bottom, so Astryx flips it
    // above.
    id: "date-input-open-flip",
    width: W,
    node: vstack(
      { padding: 2, hAlign: "start" },
      vstack({ height: 418 }),
      dateInput(JUNE),
    ),
    state: OPEN,
  },
];
