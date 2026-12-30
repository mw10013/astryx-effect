import type { DateInputLookProps } from "#astryx-effect/DateInput.ts";
import type { Case, CaseState, Node } from "#parity/cases.ts";
import { calendarRoom, ringRoom, vstack, W } from "#parity/shared/cases.ts";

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
  readonly astryxFormat?: "numeric" | undefined;
  /** An error status, the kit's `invalid` and `error` on the port. */
  readonly error?: string | undefined;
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

const dateInput = (spec: Partial<DateInputSpec> = {}): Node => ({
  component: "DateInput",
  props: { label: "Start date", ...spec },
  children: [],
});

const SIZES = ["sm", "md", "lg"] as const;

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

export const cases: readonly Case[] = [
  ...SIZES.map((size) => ({
    id: `date-input-size-${size}`,
    width: W,
    node: dateInput({ size }),
  })),
  {
    id: "date-input-value",
    width: W,
    node: dateInput({ value: "2025-06-18", astryxFormat: "numeric" }),
  },
  {
    id: "date-input-clear",
    width: W,
    node: dateInput({
      value: "2025-06-18",
      astryxFormat: "numeric",
      hasClear: true,
    }),
  },
  {
    id: "date-input-placeholder",
    width: W,
    node: dateInput({ placeholder: "Pick the first day" }),
  },
  {
    id: "date-input-status-attached-error",
    width: W,
    node: dateInput({ error: "The error message" }),
  },
  {
    id: "date-input-status-detached-warning",
    width: W,
    node: dateInput({
      status: { type: "warning", message: "The warning message" },
      statusVariant: "detached",
    }),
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
    node: calendarRoom(dateInput(JUNE)),
    state: OPEN,
  },
  {
    id: "date-input-open-value",
    width: W,
    node: calendarRoom(
      dateInput({ ...JUNE, value: "2025-06-18", astryxFormat: "numeric" }),
    ),
    state: OPEN,
  },
  {
    id: "date-input-open-error",
    width: W,
    node: calendarRoom(dateInput({ ...JUNE, error: "Pick a day in June" })),
    state: OPEN,
  },
  {
    id: "date-input-open-date-constraints",
    width: W,
    node: calendarRoom(
      dateInput({ ...JUNE, min: "2025-06-01", dateConstraints: "weekdays" }),
    ),
    state: OPEN,
  },
  ...(["hover", "focus-visible"] as const).map((pseudo) => ({
    id: `date-input-clear-${pseudo}`,
    width: W,
    node: ringRoom(
      dateInput({
        value: "2025-06-18",
        astryxFormat: "numeric",
        hasClear: true,
      }),
    ),
    state: { pseudo, target: "Clear Start date" },
    ...(pseudo === "focus-visible" && {
      expectedDiff: {
        reason: 'The port leaves out the clear button\'s "Clear" tooltip',
        differences: ['tooltip "Clear": only Astryx draws it'],
      },
    }),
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
