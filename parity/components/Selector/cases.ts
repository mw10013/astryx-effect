import type {
  SelectorOptions as PortSelectorOptions,
  SelectorSize,
} from "#astryx-effect/Selector.ts";
import type { Case, Node } from "#parity/cases.ts";
import { ringRoom, STATES, vstack, W } from "#parity/shared/cases.ts";

// Without `onEmit` and `key`, which each host wires on its own, and the
// StyleX styles.
type SelectorProps = Omit<
  PortSelectorOptions<never>,
  | "key"
  | "onEmit"
  | "containerXstyle"
  | "controlXstyle"
  | "renderOption"
  | "renderValue"
> & {
  readonly hasBadges?: boolean | undefined;
};

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly Selector: {
      readonly props: SelectorProps;
      readonly children: readonly [];
    };
  }
}

type SelectorCase = Partial<Omit<SelectorProps, "props">> & {
  readonly props?: Partial<SelectorProps["props"]> | undefined;
};
const REFERENCES = [
  { value: "none", label: "None" },
  { value: "own", label: "This folder's prompt" },
  { value: "portrait", label: "Portrait, window light" },
];
const selector = ({ props, ...look }: SelectorCase = {}): Node => ({
  component: "Selector",
  props: {
    label: "Reference",
    ...look,
    props: { items: REFERENCES, value: "own", ...props },
  },
  children: [],
});
const SELECTOR_SIZES = [
  "sm",
  "md",
  "lg",
] as const satisfies readonly SelectorSize[];

export const cases: readonly Case[] = [
  ...SELECTOR_SIZES.map((size) => ({
    id: `selector-size-${size}`,
    width: W,
    node: selector({ size }),
  })),
  {
    id: "selector-status-attached-error",
    width: W,
    node: selector({ props: { invalid: true }, error: "The error message" }),
  },
  {
    id: "selector-status-detached-warning",
    width: W,
    node: selector({
      status: { type: "warning", message: "The warning message" },
      statusVariant: "detached",
    }),
  },
  {
    id: "selector-placeholder",
    width: W,
    node: selector({ props: { value: null, placeholder: "Pick a prompt" } }),
  },
  ...SELECTOR_SIZES.map((size) => ({
    id: `selector-clear-${size}`,
    width: W,
    node: selector({ size, hasClear: true }),
  })),
  {
    // The value ellipsizes before the clear button.
    id: "selector-clear-long",
    width: 200,
    node: selector({ hasClear: true, props: { value: "portrait" } }),
  },
  {
    id: "selector-clear-status",
    width: W,
    node: selector({
      hasClear: true,
      props: { invalid: true },
      error: "Pick another",
    }),
  },
  {
    id: "selector-clear-empty",
    width: W,
    node: selector({
      hasClear: true,
      props: { value: null, placeholder: "Pick a prompt" },
    }),
  },
  {
    id: "selector-disabled",
    width: W,
    node: selector({ props: { disabled: true } }),
  },
  {
    id: "selector-read-only",
    width: W,
    node: selector({ props: { readOnly: true } }),
  },
  {
    id: "selector-width",
    width: W,
    node: selector({ width: 200 }),
  },
  {
    // A long value ellipsizes before the chevron.
    id: "selector-long",
    width: 200,
    node: selector({ props: { value: "portrait" } }),
  },
  ...SELECTOR_SIZES.map((size) => ({
    // Enter opens the list over the trigger, the selected option over the
    // value, with the keyboard's ring on it.
    id: `selector-open-${size}`,
    width: W,
    node: vstack({ padding: 10, hAlign: "start" }, selector({ size })),
    state: {
      pseudo: "focus-visible" as const,
      target: "Reference",
      opensPopover: true,
      key: "Enter",
    },
  })),
  ...SELECTOR_SIZES.map((size) => ({
    id: `selector-rendered-${size}`,
    width: W,
    node: selector({ size, hasBadges: true }),
  })),
  {
    id: "selector-rendered-open",
    width: W,
    node: vstack(
      { padding: 10, hAlign: "start" },
      selector({ hasBadges: true }),
    ),
    state: {
      pseudo: "focus-visible",
      target: "Reference",
      opensPopover: true,
      key: "Enter",
    },
  },
  ...STATES.map((pseudo) => ({
    id: `selector-${pseudo}`,
    width: W,
    node: ringRoom(selector()),
    state: { pseudo, target: "Reference" },
  })),
];
