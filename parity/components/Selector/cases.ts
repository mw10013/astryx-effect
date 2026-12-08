import type {
  SelectorOptions as PortSelectorOptions,
  SelectorSize,
} from "#astryx-effect/Selector.ts";
import type { Case, Node } from "#parity/cases.ts";
import {
  ringRoom,
  STATES,
  TEXT_INPUT_STATUS_VARIANTS,
  TEXT_INPUT_STATUSES,
  vstack,
  W,
} from "#parity/shared/cases.ts";

// Without `onEmit` and `key`, which each host wires on its own, and the
// StyleX styles.
type SelectorProps = Omit<
  PortSelectorOptions<never>,
  "key" | "onEmit" | "containerXstyle" | "controlXstyle"
>;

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
  ...TEXT_INPUT_STATUS_VARIANTS.flatMap((statusVariant) =>
    TEXT_INPUT_STATUSES.map((type) => ({
      id: `selector-status-${statusVariant}-${type}`,
      width: W,
      node: selector({
        ...(type === "error"
          ? { props: { invalid: true }, error: `The ${type} message` }
          : { status: { type, message: `The ${type} message` } }),
        statusVariant,
      }),
    })),
  ),
  {
    id: "selector-description",
    width: W,
    node: selector({ description: "Copied into the prompt" }),
  },
  {
    id: "selector-placeholder",
    width: W,
    node: selector({ props: { value: null, placeholder: "Pick a prompt" } }),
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
    id: "selector-required",
    width: W,
    node: selector({ isRequired: true }),
  },
  {
    id: "selector-optional",
    width: W,
    node: selector({ isOptional: true }),
  },
  {
    id: "selector-label-hidden",
    width: W,
    node: selector({ isLabelHidden: true }),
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
  ...STATES.map((pseudo) => ({
    id: `selector-${pseudo}`,
    width: W,
    node: ringRoom(selector()),
    state: { pseudo, target: "Reference" },
  })),
  {
    // Placed below the trigger, as Astryx's `placement` places it, low in
    // the viewport: the list fits below but ends within Astryx's 16px gutter
    // from the viewport's bottom, so Astryx flips it above.
    id: "selector-placement-below-flip",
    width: W,
    node: vstack(
      { padding: 2, hAlign: "start" },
      vstack({ height: 602 }),
      selector({ props: { alignItemWithTrigger: false, side: "bottom" } }),
    ),
    state: {
      pseudo: "focus-visible",
      target: "Reference",
      opensPopover: true,
      key: "Enter",
    },
    expectedDiff: {
      reason:
        "The kit moves focus into the list it opens, so the trigger beside the list loses its focus ring; Astryx keeps focus, and the ring, on the trigger",
    },
  },
];
