import type {
  NumberInputSize,
  NumberInputStatusType,
  NumberInputProps as PortNumberInputProps,
} from "#astryx-effect/NumberInput.ts";
import type { Case, Node } from "#parity/cases.ts";
import {
  ringRoom,
  STATES,
  TEXT_INPUT_STATUS_VARIANTS,
  TEXT_INPUT_STATUSES,
  W,
} from "#parity/shared/cases.ts";

// Without `onEmit`, which each host wires on its own, and the StyleX styles.
type NumberInputProps = Omit<
  PortNumberInputProps<never>,
  "onEmit" | "containerXstyle" | "controlXstyle"
>;

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly NumberInput: {
      readonly props: NumberInputProps;
      readonly children: readonly [];
    };
  }
}

type NumberInputCase = Partial<Omit<NumberInputProps, "props">> & {
  readonly props?: Partial<NumberInputProps["props"]> | undefined;
};
const numberInput = ({ props, ...look }: NumberInputCase = {}): Node => ({
  component: "NumberInput",
  props: { label: "Seats", ...look, props: { value: 42, ...props } },
  children: [],
});
const numberInputStatus = (
  type: NumberInputStatusType,
  message?: string,
): NumberInputCase =>
  type === "error"
    ? { props: { invalid: true }, error: message }
    : { status: { type, message } };
const SIZES = ["sm", "md", "lg"] as const satisfies readonly NumberInputSize[];

export const cases: readonly Case[] = [
  ...SIZES.flatMap((size) => [
    {
      id: `number-input-size-${size}`,
      width: W,
      node: numberInput({ size }),
    },
    {
      id: `number-input-steppers-size-${size}`,
      width: W,
      node: numberInput({ size, hasNumberSteppers: true }),
    },
  ]),
  ...TEXT_INPUT_STATUS_VARIANTS.flatMap((statusVariant) =>
    TEXT_INPUT_STATUSES.map((type) => ({
      id: `number-input-status-${statusVariant}-${type}`,
      width: W,
      node: numberInput({
        ...numberInputStatus(type, `The ${type} message`),
        statusVariant,
      }),
    })),
  ),
  {
    // The status icon sits before the stepper column.
    id: "number-input-steppers-status",
    width: W,
    node: numberInput({
      ...numberInputStatus("error", "Too many"),
      hasNumberSteppers: true,
    }),
  },
  {
    id: "number-input-description",
    width: W,
    node: numberInput({ description: "Up to 100 per team" }),
  },
  {
    id: "number-input-placeholder",
    width: W,
    node: numberInput({ props: { value: null }, placeholder: "How many" }),
  },
  {
    id: "number-input-units",
    width: W,
    node: numberInput({ units: "GB", hasNumberSteppers: true }),
  },
  {
    id: "number-input-format",
    width: W,
    node: numberInput({
      props: { value: 1234.5, format: { style: "currency", currency: "USD" } },
    }),
  },
  {
    // The increment stepper is at its bound.
    id: "number-input-steppers-max",
    width: W,
    node: numberInput({ hasNumberSteppers: true, props: { max: 42 } }),
  },
  {
    // The decrement stepper is at its bound, on a step of 5.
    id: "number-input-steppers-min-step",
    width: W,
    node: numberInput({
      hasNumberSteppers: true,
      props: { min: 42, max: 100, step: 5 },
    }),
  },
  {
    id: "number-input-disabled",
    width: W,
    node: numberInput({
      props: { disabled: true },
      hasNumberSteppers: true,
      description: "Locked",
    }),
  },
  {
    id: "number-input-read-only",
    width: W,
    node: numberInput({ props: { readOnly: true }, hasNumberSteppers: true }),
  },
  {
    id: "number-input-required",
    width: W,
    node: numberInput({ isRequired: true }),
  },
  {
    id: "number-input-optional",
    width: W,
    node: numberInput({ isOptional: true }),
  },
  {
    id: "number-input-label-hidden",
    width: W,
    node: numberInput({ isLabelHidden: true, description: "Hidden too" }),
  },
  {
    id: "number-input-width",
    width: W,
    node: numberInput({ width: 200 }),
  },
  ...STATES.flatMap((pseudo) => [
    {
      id: `number-input-${pseudo}`,
      width: W,
      node: ringRoom(numberInput({ hasNumberSteppers: true })),
      state: { pseudo, target: "Seats" },
    },
    {
      id: `number-input-status-error-${pseudo}`,
      width: W,
      node: ringRoom(numberInput(numberInputStatus("error", "Too many"))),
      state: { pseudo, target: "Seats" },
    },
  ]),
  ...(["hover", "active"] as const).map((pseudo) => ({
    id: `number-input-stepper-${pseudo}`,
    width: W,
    node: numberInput({ hasNumberSteppers: true }),
    state: { pseudo, target: "Increment Seats" },
  })),
];
