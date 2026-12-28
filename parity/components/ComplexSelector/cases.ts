import type {
  ComplexSelectorOptions,
  ComplexSelectorSize,
  ComplexSelectorVariant,
} from "#astryx-effect/ComplexSelector.ts";
import type { Case, CaseState, Child, Node } from "#parity/cases.ts";
import {
  LONG_TOOLTIP,
  ringRoom,
  STATES,
  text,
  TEXT_INPUT_STATUS_VARIANTS,
  vstack,
  W,
} from "#parity/shared/cases.ts";

// `placement` and `alignment` are Astryx's, which the port's page passes as
// the kit's `side` and `align`. `button` is the label of the control
// `renderTrigger` draws.
export type ComplexSelectorProps = Omit<
  ComplexSelectorOptions<never>,
  | "key"
  | "onEmit"
  | "props"
  | "content"
  | "triggerLabel"
  | "placeholder"
  | "renderTrigger"
  | "containerXstyle"
  | "controlXstyle"
  | "contentXstyle"
> & {
  readonly content: Child;
  readonly triggerLabel?: string | undefined;
  readonly placeholder?: string | undefined;
  readonly placement?: "above" | "below" | undefined;
  readonly alignment?: "start" | "center" | "end" | undefined;
  readonly button?: string | undefined;
  readonly props?: {
    readonly disabled?: boolean | undefined;
    readonly invalid?: boolean | undefined;
  };
};

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly ComplexSelector: {
      readonly props: ComplexSelectorProps;
      readonly children: readonly [];
    };
  }
}

const complexSelector = (props: Partial<ComplexSelectorProps> = {}): Node => ({
  component: "ComplexSelector",
  props: {
    label: "Price",
    triggerLabel: "$200 – $800",
    content: "Between $200 and $800.",
    ...props,
  },
  children: [],
});

const SIZES = [
  "sm",
  "md",
  "lg",
] as const satisfies readonly ComplexSelectorSize[];
const VARIANTS = [
  "input",
  "secondary",
  "ghost",
] as const satisfies readonly ComplexSelectorVariant[];
const STATUSES = ["warning", "success"] as const;

// The label, then the value.
const TARGET = "Price $200 – $800";

const OPEN = {
  pseudo: "focus-visible",
  target: TARGET,
  opensPopover: true,
  key: "Enter",
} as const satisfies CaseState;

/** Room above and below the box for the popup. */
const open = (props: Partial<ComplexSelectorProps> = {}) => ({
  width: W,
  node: vstack(
    { padding: 10 },
    vstack({ height: 80 }),
    complexSelector(props),
    vstack({ height: 120 }),
  ),
  state: OPEN,
});

export const cases: readonly Case[] = [
  ...VARIANTS.flatMap((variant) => [
    ...SIZES.map((size) => ({
      id: `complex-selector-${variant}-${size}`,
      width: W,
      node: complexSelector({ variant, size }),
    })),
    {
      id: `complex-selector-${variant}-placeholder`,
      width: W,
      node: complexSelector({ variant, triggerLabel: undefined }),
    },
    {
      id: `complex-selector-${variant}-disabled`,
      width: W,
      node: complexSelector({ variant, props: { disabled: true } }),
    },
    ...STATES.map((pseudo) => ({
      id: `complex-selector-${variant}-${pseudo}`,
      width: W,
      node: ringRoom(complexSelector({ variant })),
      state: { pseudo, target: TARGET },
    })),
    {
      id: `complex-selector-${variant}-error`,
      width: W,
      node: complexSelector({
        variant,
        props: { invalid: true },
        error: "Pick a price",
      }),
    },
  ]),
  {
    id: "complex-selector-placeholder-custom",
    width: W,
    node: complexSelector({
      triggerLabel: undefined,
      placeholder: "Any price",
    }),
  },
  {
    id: "complex-selector-long-value",
    width: W,
    node: complexSelector({ triggerLabel: LONG_TOOLTIP }),
  },
  ...STATUSES.flatMap((type) =>
    TEXT_INPUT_STATUS_VARIANTS.map((statusVariant) => ({
      id: `complex-selector-${type}-${statusVariant}`,
      width: W,
      node: complexSelector({
        status: { type, message: "Prices change daily" },
        statusVariant,
      }),
    })),
  ),
  {
    id: "complex-selector-description-required",
    width: W,
    node: complexSelector({
      description: "Before tax",
      isRequired: true,
      width: 200,
    }),
  },
  {
    id: "complex-selector-optional",
    width: W,
    node: complexSelector({ isOptional: true }),
  },
  {
    id: "complex-selector-label-hidden",
    width: W,
    node: complexSelector({ isLabelHidden: true, labelTooltip: "Before tax" }),
  },
  {
    id: "complex-selector-label-tooltip",
    width: W,
    node: complexSelector({
      labelTooltip: "Before tax",
      description: "Per night",
    }),
  },
  {
    id: "complex-selector-start-icon",
    width: W,
    node: complexSelector({ startIcon: "calendar" }),
  },
  {
    id: "complex-selector-loading",
    width: W,
    node: complexSelector({ isLoading: true }),
  },
  ...VARIANTS.map((variant) => ({
    id: `complex-selector-open-${variant}`,
    ...open({ variant }),
  })),
  {
    id: "complex-selector-open-above-end",
    ...open({ variant: "ghost", placement: "above", alignment: "end" }),
  },
  {
    id: "complex-selector-open-tall",
    ...open({
      content: vstack(
        { gap: 4 },
        ...Array.from({ length: 30 }, (_, index) =>
          text(`Row ${String(index + 1)}`),
        ),
      ),
    }),
  },
  {
    id: "complex-selector-render-trigger",
    ...open({ button: "Price" }),
    state: { ...OPEN, target: "Price" },
  },
];
