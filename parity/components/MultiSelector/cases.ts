import type {
  MultiSelectorSize,
  MultiSelectorTriggerDisplay,
  MultiSelectorVariant,
  MultiSelectorOptions as PortMultiSelectorOptions,
} from "#astryx-effect/MultiSelector.ts";
import type { Case, Node } from "#parity/cases.ts";
import { ringRoom, STATES, vstack, W } from "#parity/shared/cases.ts";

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
// The selected options are the first: Astryx lists the selected ones first, the
// kit lists every option in the order given.
const multiSelector = ({ props, ...look }: MultiSelectorCase = {}): Node => ({
  component: "MultiSelector",
  props: {
    label: "Fabrics",
    options: TAGS,
    ...look,
    props: { value: ["wool", "cotton"], ...props },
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

const open = (node: Node, key = "Enter"): Pick<Case, "node" | "state"> => ({
  // Room below the box for the list.
  node: vstack({ padding: 10, hAlign: "start" }, node, vstack({ height: 240 })),
  state: {
    pseudo: "focus-visible",
    target: "Fabrics",
    opensPopover: true,
    key,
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
  ...VARIANTS.filter((variant) => variant !== "input").map((variant) => ({
    id: `multiselector-variant-${variant}-focus-visible`,
    width: W,
    node: ringRoom(multiSelector({ variant })),
    state: { pseudo: "focus-visible" as const, target: "Fabrics" },
  })),
  {
    id: "multiselector-read-only",
    width: W,
    node: multiSelector({ props: { readOnly: true } }),
  },
  {
    id: "multiselector-status-attached-error",
    width: W,
    node: multiSelector({
      props: { invalid: true },
      error: "The error message",
    }),
  },
  {
    id: "multiselector-status-detached-warning",
    width: W,
    node: multiSelector({
      status: { type: "warning", message: "The warning message" },
      statusVariant: "detached",
    }),
  },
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
    ...open(multiSelector({ hasSearch: true })),
    expectedDiff: {
      reason:
        "The kit's combobox highlights the first selected option when its list opens; Astryx's highlights no row until a key moves it",
    },
  },
  ...SIZES.map((size) => ({
    // Buttons beside options, one of them disabled. Enter would close the
    // kit's searched list again as it is let go, with nothing selected.
    id: `multiselector-open-actions-${size}`,
    width: W,
    ...open(
      multiSelector({
        size,
        hasSearch: true,
        props: { value: [] },
        options: TAGS.map((tag, index) => ({
          ...tag,
          disabled: index === 3,
          action:
            index === 1
              ? undefined
              : { label: `Edit ${tag.label}`, icon: "wrench" as const },
        })),
      }),
      "ArrowDown",
    ),
  })),
  {
    id: "multiselector-open-empty",
    width: W,
    ...open(multiSelector({ options: [], props: { value: [] } })),
    expectedDiff: {
      reason:
        "The kit sets a popup's width to whole pixels; Astryx leaves its fraction, so with Linux's fonts the centered text sits 0.05px apart",
      linuxMaxPixels: 8,
    },
  },
];
