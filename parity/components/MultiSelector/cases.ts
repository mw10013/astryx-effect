import type {
  MultiSelectorSize,
  MultiSelectorTriggerDisplay,
  MultiSelectorVariant,
  MultiSelectorOptions as PortMultiSelectorOptions,
} from "#astryx-effect/MultiSelector.ts";
import type { Case, Node } from "#parity/cases.ts";
import {
  ringRoom,
  STATES,
  TEXT_INPUT_STATUS_VARIANTS,
  TEXT_INPUT_STATUSES,
  vstack,
  W,
} from "#parity/shared/cases.ts";

// Without `onEmit`, `key` and `formatValue`, which each host wires on its
// own, and the StyleX styles.
type MultiSelectorProps = Omit<
  PortMultiSelectorOptions<never>,
  "key" | "onEmit" | "formatValue" | "containerXstyle" | "controlXstyle"
>;

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly MultiSelector: {
      readonly props: MultiSelectorProps;
      readonly children: readonly [];
    };
  }
}

type MultiSelectorCase = Partial<Omit<MultiSelectorProps, "props">> & {
  readonly props?: Partial<MultiSelectorProps["props"]> | undefined;
};
const TAGS = [
  { value: "wool", label: "Wool" },
  { value: "cotton", label: "Cotton" },
  { value: "linen", label: "Linen" },
  { value: "silk", label: "Silk" },
  { value: "denim", label: "Denim, raw selvedge" },
];
const multiSelector = ({ props, ...look }: MultiSelectorCase = {}): Node => ({
  component: "MultiSelector",
  props: {
    label: "Fabrics",
    options: TAGS,
    ...look,
    props: { value: ["wool", "linen"], ...props },
  },
  children: [],
});
const SIZES = [
  "sm",
  "md",
  "lg",
] as const satisfies readonly MultiSelectorSize[];
const VARIANTS = [
  "input",
  "secondary",
  "ghost",
] as const satisfies readonly MultiSelectorVariant[];
const DISPLAYS = [
  "count",
  "labels",
  "badges",
] as const satisfies readonly MultiSelectorTriggerDisplay[];
const ALL = TAGS.map(({ value }) => value);
// The kit's lists open on the first selected option; Astryx's on the first row.
const OPENS_ON_SELECTED = {
  reason:
    "The kit's select opens on the first selected option and focuses it, so its ring is there; Astryx's opens on the first row, the select-all row",
};

const open = (node: Node): Pick<Case, "node" | "state"> => ({
  // Room below the box for the list.
  node: vstack({ padding: 10, hAlign: "start" }, node, vstack({ height: 240 })),
  state: {
    pseudo: "focus-visible",
    target: "Fabrics",
    opensPopover: true,
    key: "Enter",
  },
});

export const cases: readonly Case[] = [
  ...DISPLAYS.flatMap((triggerDisplay) => [
    {
      id: `multiselector-display-${triggerDisplay}`,
      width: W,
      node: multiSelector({ triggerDisplay }),
    },
    {
      // Past three labels or badges, the rest is a count.
      id: `multiselector-display-${triggerDisplay}-overflow`,
      width: W,
      node: multiSelector({ triggerDisplay, props: { value: ALL } }),
    },
  ]),
  {
    id: "multiselector-display-badges-max",
    width: W,
    node: multiSelector({
      triggerDisplay: "badges",
      maxBadges: 1,
      props: { value: ALL },
    }),
  },
  {
    id: "multiselector-placeholder",
    width: W,
    node: multiSelector({ props: { value: [] } }),
  },
  {
    id: "multiselector-placeholder-custom",
    width: W,
    node: multiSelector({ placeholder: "Pick fabrics", props: { value: [] } }),
  },
  ...SIZES.flatMap((size) =>
    ["count", "badges"].map((triggerDisplay) => ({
      id: `multiselector-size-${size}-${triggerDisplay}`,
      width: W,
      node: multiSelector({
        size,
        triggerDisplay: triggerDisplay as MultiSelectorTriggerDisplay,
      }),
    })),
  ),
  ...VARIANTS.map((variant) => ({
    id: `multiselector-variant-${variant}`,
    width: W,
    node: multiSelector({ variant }),
  })),
  ...VARIANTS.map((variant) => ({
    id: `multiselector-variant-${variant}-disabled`,
    width: W,
    node: multiSelector({ variant, props: { disabled: true } }),
  })),
  {
    id: "multiselector-read-only",
    width: W,
    node: multiSelector({ props: { readOnly: true } }),
  },
  ...TEXT_INPUT_STATUS_VARIANTS.flatMap((statusVariant) =>
    TEXT_INPUT_STATUSES.map((type) => ({
      id: `multiselector-status-${statusVariant}-${type}`,
      width: W,
      node: multiSelector({
        ...(type === "error"
          ? { props: { invalid: true }, error: `The ${type} message` }
          : { status: { type, message: `The ${type} message` } }),
        statusVariant,
      }),
    })),
  ),
  {
    // A borderless box keeps its message apart by default.
    id: "multiselector-status-secondary-warning",
    width: W,
    node: multiSelector({
      variant: "secondary",
      status: { type: "warning", message: "The warning message" },
    }),
  },
  {
    id: "multiselector-description",
    width: W,
    node: multiSelector({ description: "Shown on the product page" }),
  },
  {
    id: "multiselector-required",
    width: W,
    node: multiSelector({ isRequired: true }),
  },
  {
    id: "multiselector-label-hidden",
    width: W,
    node: multiSelector({ isLabelHidden: true }),
  },
  {
    id: "multiselector-width",
    width: W,
    node: multiSelector({ width: 200 }),
  },
  {
    id: "multiselector-start-icon",
    width: W,
    node: multiSelector({ startIcon: "search" }),
  },
  {
    id: "multiselector-loading",
    width: W,
    node: multiSelector({ isLoading: true }),
  },
  {
    id: "multiselector-clear",
    width: W,
    node: multiSelector({ hasClear: true, triggerDisplay: "badges" }),
  },
  ...STATES.map((pseudo) => ({
    id: `multiselector-${pseudo}`,
    width: W,
    node: ringRoom(multiSelector()),
    state: { pseudo, target: "Fabrics" },
  })),
  ...SIZES.map((size) => ({
    // Enter opens the list below the box, each row's checkbox drawn.
    id: `multiselector-open-${size}`,
    width: W,
    ...open(multiSelector({ size })),
  })),
  {
    id: "multiselector-open-select-all",
    width: W,
    ...open(multiSelector({ hasSelectAll: true })),
    expectedDiff: OPENS_ON_SELECTED,
  },
  {
    id: "multiselector-open-select-all-checked",
    width: W,
    ...open(multiSelector({ hasSelectAll: true, props: { value: ALL } })),
    expectedDiff: OPENS_ON_SELECTED,
  },
  {
    id: "multiselector-open-indicator-end",
    width: W,
    ...open(multiSelector({ indicatorPosition: "end" })),
  },
  {
    id: "multiselector-open-sections",
    width: W,
    ...open(
      multiSelector({
        options: [
          { type: "section", title: "Natural", options: TAGS.slice(0, 3) },
          { type: "divider" },
          { type: "section", title: "Other", options: TAGS.slice(3) },
          { value: "blend", label: "Blend", disabled: true },
        ],
      }),
    ),
  },
  {
    id: "multiselector-open-search",
    width: W,
    ...open(multiSelector({ hasSearch: true, hasSelectAll: true })),
    expectedDiff: {
      reason:
        "The kit's combobox highlights the first selected option when its list opens; Astryx's highlights no row until a key moves it",
    },
  },
  {
    id: "multiselector-open-empty",
    width: W,
    ...open(multiSelector({ options: [], props: { value: [] } })),
  },
];
