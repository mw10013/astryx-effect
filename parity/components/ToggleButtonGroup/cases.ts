import type {
  ToggleButtonGroupProps as PortToggleButtonGroupProps,
  ToggleButtonGroupItem,
} from "#astryx-effect/ToggleButtonGroup.ts";
import type { Case, Node } from "#parity/cases.ts";
import { ringRoom, STATES, W } from "#parity/shared/cases.ts";

/** A toggle button group with its toggles, text only. */
type ToggleButtonGroupProps = Omit<
  PortToggleButtonGroupProps<never>,
  "key" | "onEmit" | "renderItems" | "xstyle"
> & {
  readonly items: readonly Omit<
    ToggleButtonGroupItem<never>,
    "icon" | "isIconOnly"
  >[];
};

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly ToggleButtonGroup: {
      readonly props: ToggleButtonGroupProps;
      readonly children: readonly [];
    };
  }
}

const MODES = [
  { value: "move", label: "Move" },
  { value: "copy", label: "Copy" },
  { value: "link", label: "Link" },
] as const;
const toggleGroup = (
  props: Partial<Omit<ToggleButtonGroupProps, "props">> & {
    readonly props?: Partial<ToggleButtonGroupProps["props"]>;
  } = {},
): Node => ({
  component: "ToggleButtonGroup",
  props: {
    label: "Transfer mode",
    items: MODES,
    ...props,
    props: { value: ["move"], ...props.props },
  },
  children: [],
});

export const cases: readonly Case[] = [
  ...(["sm", "md", "lg"] as const).map((size) => ({
    id: `toggle-button-group-size-${size}`,
    width: W,
    node: ringRoom(toggleGroup({ size })),
  })),
  {
    id: "toggle-button-group-none",
    width: W,
    node: ringRoom(toggleGroup({ props: { value: [] } })),
  },
  {
    id: "toggle-button-group-multiple",
    width: W,
    node: ringRoom(
      toggleGroup({ props: { value: ["move", "link"], multiple: true } }),
    ),
  },
  {
    id: "toggle-button-group-disabled",
    width: W,
    node: ringRoom(toggleGroup({ props: { disabled: true } })),
  },
  {
    id: "toggle-button-group-item-disabled",
    width: W,
    node: ringRoom(
      toggleGroup({
        items: [MODES[0], MODES[1], { ...MODES[2], disabled: true }],
      }),
    ),
  },
  {
    id: "toggle-button-group-vertical",
    width: W,
    node: ringRoom(toggleGroup({ props: { orientation: "vertical" } })),
  },
  ...(["hover", "focus-visible"] as const).map((pseudo) => ({
    id: `toggle-button-group-vertical-${pseudo}`,
    width: W,
    node: ringRoom(toggleGroup({ props: { orientation: "vertical" } })),
    state: { pseudo, target: pseudo === "focus-visible" ? "Move" : "Copy" },
  })),
  ...STATES.map((pseudo) => ({
    // Focus lands on the pressed toggle, the group's one tab stop; a pointer
    // presses one that is not pressed.
    id: `toggle-button-group-${pseudo}`,
    width: W,
    node: ringRoom(toggleGroup()),
    state: { pseudo, target: pseudo === "focus-visible" ? "Move" : "Copy" },
  })),
];
