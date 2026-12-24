import type {
  CheckboxInputSize,
  CheckboxInputProps as PortCheckboxInputProps,
} from "#astryx-effect/CheckboxInput.ts";
import type { Case, Node } from "#parity/cases.ts";
import { ringRoom, STAR, STATES, W } from "#parity/shared/cases.ts";

// Without `onEmit`, which each host wires on its own, the StyleX styles and
// the key; a text label icon.
type CheckboxInputProps = Omit<
  PortCheckboxInputProps<never>,
  "onEmit" | "xstyle" | "key" | "labelIcon"
> & { readonly labelIcon?: string | undefined };

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly CheckboxInput: {
      readonly props: CheckboxInputProps;
      readonly children: readonly [];
    };
  }
}

type CheckboxInputCase = Partial<Omit<CheckboxInputProps, "props">> & {
  readonly props?: CheckboxInputProps["props"] | undefined;
};
const checkboxInput = ({ props, ...look }: CheckboxInputCase = {}): Node => ({
  component: "CheckboxInput",
  props: { label: "Accept terms", ...look, props: { ...props } },
  children: [],
});
const CHECKBOX_SIZES = [
  "sm",
  "md",
] as const satisfies readonly CheckboxInputSize[];
const CHECKED = {
  unchecked: {},
  checked: { checked: true },
  indeterminate: { indeterminate: true },
} as const;

export const cases: readonly Case[] = [
  ...CHECKBOX_SIZES.flatMap((size) =>
    Object.entries(CHECKED).map(([state, props]) => ({
      id: `checkbox-input-${size}-${state}`,
      width: W,
      node: checkboxInput({ size, props }),
    })),
  ),
  ...Object.entries(CHECKED).map(([state, props]) => ({
    id: `checkbox-input-disabled-${state}`,
    width: W,
    node: checkboxInput({ props: { ...props, disabled: true } }),
  })),
  {
    id: "checkbox-input-read-only",
    width: W,
    node: checkboxInput({ props: { checked: true, readOnly: true } }),
  },
  {
    id: "checkbox-input-read-only-unchecked",
    width: W,
    node: checkboxInput({ props: { readOnly: true } }),
  },
  {
    // `disabledMessage` is the disabled control's `title`.
    id: "checkbox-input-disabled-message",
    width: W,
    node: checkboxInput({
      disabledMessage: "Ask an admin to change this",
      props: { disabled: true },
    }),
  },
  {
    id: "checkbox-input-description",
    width: W,
    node: checkboxInput({ description: "You can change this later" }),
  },
  {
    id: "checkbox-input-label-hidden",
    width: W,
    node: checkboxInput({
      isLabelHidden: true,
      description: "You can change this later",
    }),
  },
  {
    id: "checkbox-input-optional",
    width: W,
    node: checkboxInput({ isOptional: true }),
  },
  {
    id: "checkbox-input-required",
    width: W,
    node: checkboxInput({ isRequired: true }),
  },
  {
    id: "checkbox-input-label-icon",
    width: W,
    node: checkboxInput({ labelIcon: STAR }),
  },
  {
    id: "checkbox-input-width",
    width: W,
    node: checkboxInput({ width: 160, label: "A long label that wraps" }),
  },
  {
    id: "checkbox-input-status-error",
    width: W,
    node: checkboxInput({
      props: { invalid: true },
      error: "The error message",
    }),
  },
  ...(["warning", "success"] as const).map((type) => ({
    id: `checkbox-input-status-${type}`,
    width: W,
    node: checkboxInput({ status: { type, message: `The ${type} message` } }),
  })),
  ...(["unchecked", "checked"] as const).flatMap((state) =>
    STATES.map((pseudo) => ({
      id: `checkbox-input-${state}-${pseudo}`,
      width: W,
      node: ringRoom(checkboxInput({ props: CHECKED[state] })),
      state: { pseudo, target: "Accept terms" },
    })),
  ),
];
