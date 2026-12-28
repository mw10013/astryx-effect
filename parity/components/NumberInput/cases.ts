import type {
  NumberInputSize,
  NumberInputProps as PortNumberInputProps,
} from "#astryx-effect/NumberInput.ts";
import type { Case, Node } from "#parity/cases.ts";
import { ringRoom, STATES, W } from "#parity/shared/cases.ts";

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
const SIZES = ["sm", "md", "lg"] as const satisfies readonly NumberInputSize[];

export const cases: readonly Case[] = [
  {
    id: "number-input-help-or-busy",
    width: W,
    node: numberInput({ labelIcon: "info" }),
  },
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
  {
    id: "number-input-status-attached-error",
    width: W,
    node: numberInput({ props: { invalid: true }, error: "The error message" }),
  },
  {
    id: "number-input-status-detached-warning",
    width: W,
    node: numberInput({
      status: { type: "warning", message: "The warning message" },
      statusVariant: "detached",
    }),
  },
  {
    // The status icon sits before the stepper column.
    id: "number-input-steppers-status",
    width: W,
    node: numberInput({
      props: { invalid: true },
      error: "Too many",
      hasNumberSteppers: true,
    }),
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
  ...SIZES.map((size) => ({
    id: `number-input-start-icon-${size}`,
    width: W,
    node: numberInput({ size, startIcon: "search" }),
  })),
  {
    id: "number-input-clear",
    width: W,
    node: numberInput({ hasClear: true }),
  },
  {
    id: "number-input-clear-units-status",
    width: W,
    node: numberInput({
      hasClear: true,
      units: "GB",
      hasNumberSteppers: true,
      props: { invalid: true },
      error: "Too many",
    }),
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
      node: ringRoom(
        numberInput({ props: { invalid: true }, error: "Too many" }),
      ),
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
