import type {
  SwitchProps as PortSwitchProps,
  SwitchSize,
} from "#astryx-effect/Switch.ts";
import type { Case, Node } from "#parity/cases.ts";
import { ringRoom, STATES, W } from "#parity/shared/cases.ts";

// Without `onToggle`, which each host wires on its own, and the StyleX styles.
type SwitchProps = Omit<PortSwitchProps<never>, "onToggle" | "xstyle">;

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly Switch: {
      readonly props: SwitchProps;
      readonly children: readonly [];
    };
  }
}

type SwitchCase = Partial<Omit<SwitchProps, "props">> & {
  readonly props?: Partial<SwitchProps["props"]> | undefined;
};
const switchNode = ({ props, ...look }: SwitchCase = {}): Node => ({
  component: "Switch",
  props: {
    label: "Notifications",
    ...look,
    props: { checked: false, ...props },
  },
  children: [],
});
const SIZES = ["sm", "md"] as const satisfies readonly SwitchSize[];
const CHECKED = [false, true] as const;
const onOff = (checked: boolean) => (checked ? "on" : "off");

export const cases: readonly Case[] = [
  {
    id: "switch-help-or-busy",
    width: W,
    node: switchNode({ labelIcon: "info" }),
  },
  ...SIZES.flatMap((size) =>
    CHECKED.map((checked) => ({
      id: `switch-${size}-${onOff(checked)}`,
      width: W,
      node: switchNode({ size, props: { checked } }),
    })),
  ),
  ...CHECKED.map((checked) => ({
    id: `switch-disabled-${onOff(checked)}`,
    width: W,
    node: switchNode({ props: { checked, disabled: true } }),
  })),
  ...SIZES.map((size) => ({
    id: `switch-loading-${size}`,
    width: W,
    node: switchNode({ size, isLoading: true, props: { checked: true } }),
  })),
  {
    id: "switch-description",
    width: W,
    node: switchNode({ description: "Email me when someone replies" }),
  },
  {
    id: "switch-description-sm",
    width: W,
    node: switchNode({
      size: "sm",
      description: "Email me when someone replies",
    }),
  },
  {
    // The hidden label takes no room, so the row is the track alone.
    id: "switch-label-hidden",
    width: W,
    node: switchNode({ isLabelHidden: true, description: "Hidden too" }),
  },
  {
    id: "switch-label-start",
    width: W,
    node: switchNode({ labelPosition: "start" }),
  },
  {
    id: "switch-label-spread",
    width: W,
    node: switchNode({ labelSpacing: "spread", props: { checked: true } }),
  },
  {
    id: "switch-label-start-spread",
    width: W,
    node: switchNode({ labelPosition: "start", labelSpacing: "spread" }),
  },
  {
    id: "switch-width",
    width: W,
    node: switchNode({ width: 200, labelSpacing: "spread" }),
  },
  {
    id: "switch-required",
    width: W,
    node: switchNode({ isRequired: true }),
  },
  {
    id: "switch-optional",
    width: W,
    node: switchNode({ isOptional: true }),
  },
  {
    id: "switch-status-warning",
    width: W,
    node: switchNode({
      status: { type: "warning", message: "Replies may be delayed" },
    }),
  },
  {
    id: "switch-status-success",
    width: W,
    node: switchNode({
      status: { type: "success", message: "Saved" },
      props: { checked: true },
    }),
  },
  {
    id: "switch-status-error",
    width: W,
    node: switchNode({
      props: { invalid: true },
      error: "Turn this on to continue",
      description: "Required for alerts",
    }),
  },
  ...CHECKED.flatMap((checked) =>
    STATES.map((pseudo) => ({
      id: `switch-${onOff(checked)}-${pseudo}`,
      width: W,
      node: ringRoom(switchNode({ props: { checked } })),
      state: { pseudo, target: "Notifications" },
    })),
  ),
];
