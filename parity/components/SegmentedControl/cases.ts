import type {
  SegmentedControlItemProps as PortSegmentedControlItemProps,
  SegmentedControlProps as PortSegmentedControlProps,
  SegmentedControlSize,
} from "#astryx-effect/SegmentedControl.ts";
import type { Case, Node, NodeOf } from "#parity/cases.ts";
import { ringRoom, STATES, W } from "#parity/shared/cases.ts";

// Without `onEmit` and `key`, which each host wires on its own; a text icon.
type SegmentedControlProps = Omit<
  PortSegmentedControlProps<never>,
  "xstyle" | "onEmit" | "key"
>;
type SegmentedControlItemProps = Omit<
  PortSegmentedControlItemProps<never>,
  "icon"
> & { readonly icon?: string | undefined };

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly SegmentedControl: {
      readonly props: SegmentedControlProps;
      readonly children: readonly NodeOf<"SegmentedControlItem">[];
    };
    readonly SegmentedControlItem: {
      readonly props: SegmentedControlItemProps;
      readonly children: readonly [];
    };
  }
}

const segmented = (
  props: SegmentedControlProps,
  ...items: SegmentedControlItemProps[]
): Node => ({
  component: "SegmentedControl",
  props,
  children: items.map((item) => ({
    component: "SegmentedControlItem",
    props: item,
    children: [],
  })),
});
const SEGMENTS = [
  { value: "small", label: "Small" },
  { value: "medium", label: "Medium" },
  { value: "large", label: "Large" },
] as const;
const SEGMENTED_SIZES = [
  "sm",
  "md",
  "lg",
] as const satisfies readonly SegmentedControlSize[];

export const cases: readonly Case[] = [
  ...SEGMENTED_SIZES.map((size) => ({
    id: `segmented-size-${size}`,
    width: W,
    node: segmented(
      { props: { value: "medium" }, label: "Size", size },
      ...SEGMENTS,
    ),
  })),
  {
    id: "segmented-item-disabled",
    width: W,
    node: segmented(
      { props: { value: "small" }, label: "Size" },
      ...SEGMENTS.map((item) => ({
        ...item,
        disabled: item.value === "large",
      })),
    ),
  },
  {
    id: "segmented-disabled",
    width: W,
    node: segmented(
      { props: { value: "small", disabled: true }, label: "Size" },
      ...SEGMENTS,
    ),
  },
  {
    id: "segmented-fill",
    width: W,
    node: segmented(
      { props: { value: "large" }, label: "Size", layout: "fill" },
      ...SEGMENTS,
    ),
  },
  {
    // The message is the group's `title`, which no screenshot shows.
    id: "segmented-disabled-message",
    width: W,
    node: segmented(
      {
        props: { value: "small", disabled: true },
        label: "Size",
        disabledMessage: "Sizes are locked",
      },
      ...SEGMENTS,
    ),
  },
  ...(["sm", "lg"] as const).map((size) => ({
    id: `segmented-fill-${size}`,
    width: W,
    node: segmented(
      { props: { value: "large" }, label: "Size", layout: "fill", size },
      ...SEGMENTS,
    ),
  })),
  {
    id: "segmented-icon-disabled",
    width: W,
    node: segmented(
      { props: { value: "grid" }, label: "View" },
      { value: "grid", label: "Grid", icon: "▦" },
      { value: "list", label: "List", icon: "☰", disabled: true },
      {
        value: "table",
        label: "Table",
        icon: "▤",
        isLabelHidden: true,
        disabled: true,
      },
    ),
  },
  {
    id: "segmented-narrow",
    width: 120,
    node: segmented({ props: { value: "small" }, label: "Size" }, ...SEGMENTS),
  },
  {
    id: "segmented-icon",
    width: W,
    node: segmented(
      { props: { value: "grid" }, label: "View" },
      { value: "grid", label: "Grid", icon: "▦" },
      { value: "list", label: "List", icon: "☰", isLabelHidden: true },
    ),
  },
  ...STATES.map((pseudo) => ({
    // Focus lands on the selected segment, the group's one tab stop; a
    // pointer presses one that is not selected.
    id: `segmented-${pseudo}`,
    width: W,
    node: ringRoom(
      segmented({ props: { value: "medium" }, label: "Size" }, ...SEGMENTS),
    ),
    state: {
      pseudo,
      target: pseudo === "focus-visible" ? "Medium" : "Small",
    },
    ...(pseudo === "focus-visible" && {
      expectedDiff: {
        reason:
          "Astryx shows its arrow-key hint popover on first keyboard focus; the kit's RadioGroup has no hint, and the port takes the kit's behavior as it is",
      },
    }),
  })),
];
