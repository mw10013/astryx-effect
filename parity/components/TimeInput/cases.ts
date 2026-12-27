import type { TimeInputLookProps } from "#astryx-effect/TimeInput.ts";
import type { Case, Node } from "#parity/cases.ts";
import { ringRoom, W } from "#parity/shared/cases.ts";

/** A time field, its times written as `HH:mm` as both sides read them. */
export type TimeInputSpec = Omit<
  TimeInputLookProps,
  "containerXstyle" | "controlXstyle"
> & {
  readonly value?: string | undefined;
  readonly isDisabled?: boolean | undefined;
  readonly hasSeconds?: boolean | undefined;
  readonly hourFormat?: "12h" | "24h" | undefined;
  /** An error status, the kit's `invalid` and `error` on the port. */
  readonly error?: string | undefined;
};

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly TimeInput: {
      readonly props: TimeInputSpec;
      readonly children: readonly [];
    };
  }
}

const LABEL = "Start time";

const timeInput = (spec: Partial<TimeInputSpec> = {}): Node => ({
  component: "TimeInput",
  props: { label: LABEL, ...spec },
  children: [],
});

const SIZES = ["sm", "md", "lg"] as const;

export const cases: readonly Case[] = [
  ...SIZES.map((size) => ({
    id: `time-input-size-${size}`,
    width: W,
    node: timeInput({ size }),
  })),
  { id: "time-input-value", width: W, node: timeInput({ value: "14:30" }) },
  {
    id: "time-input-value-24h",
    width: W,
    node: timeInput({ value: "14:30", hourFormat: "24h" }),
  },
  {
    id: "time-input-seconds",
    width: W,
    node: timeInput({ value: "14:30:15", hasSeconds: true }),
  },
  {
    id: "time-input-clear",
    width: W,
    node: timeInput({ value: "09:05", hasClear: true }),
  },
  {
    id: "time-input-placeholder",
    width: W,
    node: timeInput({ placeholder: "Pick the start" }),
  },
  {
    id: "time-input-status-attached-error",
    width: W,
    node: timeInput({ error: "The error message" }),
  },
  {
    id: "time-input-status-detached-warning",
    width: W,
    node: timeInput({
      status: { type: "warning", message: "The warning message" },
      statusVariant: "detached",
    }),
  },
  {
    id: "time-input-clear-disabled",
    width: W,
    node: timeInput({ value: "09:05", hasClear: true, isDisabled: true }),
  },
  {
    id: "time-input-clear-empty",
    width: W,
    node: timeInput({ hasClear: true }),
  },
  {
    id: "time-input-disabled",
    width: W,
    node: timeInput({ isDisabled: true, value: "14:30" }),
  },
  { id: "time-input-loading", width: W, node: timeInput({ isLoading: true }) },
  { id: "time-input-width", width: W, node: timeInput({ width: 180 }) },
  {
    // With a value: the empty field's hint is the kit's `pattern`.
    id: "time-input-focus-visible",
    width: W,
    node: ringRoom(timeInput({ value: "14:30" })),
    state: { pseudo: "focus-visible", target: LABEL },
  },
  {
    id: "time-input-hover",
    width: W,
    node: ringRoom(timeInput()),
    state: { pseudo: "hover", target: LABEL },
  },
];
