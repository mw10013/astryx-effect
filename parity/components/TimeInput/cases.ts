import type { TimeInputLookProps } from "#astryx-effect/TimeInput.ts";
import type { Case, Node } from "#parity/cases.ts";
import {
  ringRoom,
  TEXT_INPUT_STATUS_VARIANTS,
  TEXT_INPUT_STATUSES,
  W,
} from "#parity/shared/cases.ts";

/** A time field, its times written as `HH:mm` as both sides read them. */
export type TimeInputSpec = Omit<
  TimeInputLookProps,
  "containerXstyle" | "controlXstyle" | "min" | "max"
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
  ...TEXT_INPUT_STATUS_VARIANTS.flatMap((statusVariant) =>
    TEXT_INPUT_STATUSES.map((type) => ({
      id: `time-input-status-${statusVariant}-${type}`,
      width: W,
      node: timeInput({
        ...(type === "error"
          ? { error: `The ${type} message` }
          : { status: { type, message: `The ${type} message` } }),
        statusVariant,
      }),
    })),
  ),
  ...(["warning", "success"] as const).map((type) => ({
    // A status with no message: the field's border alone.
    id: `time-input-status-${type}-no-message`,
    width: W,
    node: timeInput({ status: { type } }),
  })),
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
    id: "time-input-description",
    width: W,
    node: timeInput({ description: "When the meeting starts" }),
  },
  {
    id: "time-input-required",
    width: W,
    node: timeInput({ isRequired: true }),
  },
  {
    id: "time-input-optional",
    width: W,
    node: timeInput({ isOptional: true }),
  },
  {
    id: "time-input-label-hidden",
    width: W,
    node: timeInput({ isLabelHidden: true }),
  },
  {
    id: "time-input-disabled",
    width: W,
    node: timeInput({ isDisabled: true, value: "14:30" }),
  },
  { id: "time-input-loading", width: W, node: timeInput({ isLoading: true }) },
  { id: "time-input-width", width: W, node: timeInput({ width: 180 }) },
  {
    id: "time-input-focus-visible",
    width: W,
    node: ringRoom(timeInput()),
    state: { pseudo: "focus-visible", target: LABEL },
  },
  {
    id: "time-input-focus-visible-24h",
    width: W,
    node: ringRoom(timeInput({ hourFormat: "24h" })),
    state: { pseudo: "focus-visible", target: LABEL },
  },
  {
    id: "time-input-hover",
    width: W,
    node: ringRoom(timeInput()),
    state: { pseudo: "hover", target: LABEL },
  },
];
