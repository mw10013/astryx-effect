import type {
  SelectorOptions as PortSelectorOptions,
  SelectorSize,
  SelectorVariant,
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
  | "renderTrigger"
  | "emptyText"
  | "emptySearchText"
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

const VARIANTS = [
  "input",
  "secondary",
  "ghost",
] as const satisfies readonly SelectorVariant[];
const RICH = [
  { value: "draft", label: "Draft", icon: "clock", description: "Only you" },
  { value: "live", label: "Live", icon: "success", description: "Everyone" },
  { value: "gone", label: "Gone", icon: "error", disabled: true },
] as const;

const open = (node: Node, key = "Enter"): Pick<Case, "node" | "state"> => ({
  // Room around the box for the list.
  node: vstack({ padding: 10, hAlign: "start" }, node, vstack({ height: 240 })),
  state: {
    pseudo: "focus-visible",
    target: "Reference",
    opensPopover: true,
    key,
  },
});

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
  ...VARIANTS.flatMap((variant) => [
    {
      id: `selector-variant-${variant}`,
      width: W,
      node: selector({ variant }),
    },
    {
      id: `selector-variant-${variant}-disabled`,
      width: W,
      node: selector({ variant, props: { disabled: true } }),
    },
    {
      id: `selector-variant-${variant}-clear`,
      width: W,
      node: selector({ variant, hasClear: true }),
    },
    {
      id: `selector-variant-${variant}-open`,
      width: W,
      ...open(selector({ variant })),
      ...(variant !== "input" && {
        expectedDiff: {
          reason:
            "Astryx keeps focus on the trigger, so its ring shows past the list; the kit moves focus to the option",
        },
      }),
    },
  ]),
  ...VARIANTS.filter((variant) => variant !== "input").flatMap((variant) =>
    // Astryx draws the press on a box around the control, which a forced press
    // doesn't reach.
    STATES.filter((pseudo) => pseudo !== "active").map((pseudo) => ({
      id: `selector-variant-${variant}-${pseudo}`,
      width: W,
      node: ringRoom(selector({ variant })),
      state: { pseudo, target: "Reference" },
    })),
  ),
  {
    // A borderless box keeps its message apart by default.
    id: "selector-variant-secondary-warning",
    width: W,
    node: selector({
      variant: "secondary",
      status: { type: "warning", message: "The warning message" },
    }),
  },
  ...SELECTOR_SIZES.map((size) => ({
    id: `selector-start-icon-${size}`,
    width: W,
    node: selector({ size, startIcon: "search" }),
  })),
  {
    id: "selector-start-icon-placeholder",
    width: W,
    node: selector({ startIcon: "search", props: { value: null } }),
  },
  {
    id: "selector-option-icon",
    width: W,
    node: selector({ props: { items: RICH, value: "live" } }),
  },
  {
    id: "selector-loading",
    width: W,
    node: selector({ isLoading: true }),
  },
  ...SELECTOR_SIZES.map((size) => ({
    id: `selector-open-rich-${size}`,
    width: W,
    ...open(selector({ size, props: { items: RICH, value: "draft" } })),
  })),
  {
    id: "selector-open-indicator-start",
    width: W,
    ...open(selector({ indicatorPosition: "start" })),
  },
  {
    id: "selector-open-sections",
    width: W,
    ...open(
      selector({
        props: {
          value: "own",
          items: [
            { type: "section", title: "Mine", options: REFERENCES.slice(1) },
            { type: "divider" },
            { type: "section", title: "Other", options: [{ value: "Blank" }] },
            { value: "none", label: "None", disabled: true },
          ],
        },
      }),
    ),
  },
  {
    // Astryx's trigger adds the text it shows to its name, so it shows none.
    id: "selector-open-search",
    width: W,
    ...open(
      selector({ hasSearch: true, props: { value: null, placeholder: "" } }),
      "ArrowDown",
    ),
  },
  {
    id: "selector-open-empty",
    width: W,
    ...open(selector({ props: { items: [], value: null } })),
    expectedDiff: {
      reason:
        "The kit sets a popup's width to whole pixels; Astryx leaves its fraction, so with Linux's fonts the centered text sits 0.05px apart",
      linuxMaxPixels: 8,
    },
  },
  ...STATES.map((pseudo) => ({
    id: `selector-${pseudo}`,
    width: W,
    node: ringRoom(selector()),
    state: { pseudo, target: "Reference" },
  })),
];
