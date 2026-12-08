import type {
  RadioListItemProps as PortRadioListItemProps,
  RadioListProps as PortRadioListProps,
  RadioListSize,
} from "#astryx-effect/RadioList.ts";
import type { Case, Node, NodeOf } from "#parity/cases.ts";
import { ringRoom, STATES, W } from "#parity/shared/cases.ts";

// Without `onEmit` and `key`, which each host wires on its own, and the
// StyleX styles; text slots.
type RadioListProps = Omit<
  PortRadioListProps<never>,
  "onEmit" | "key" | "containerXstyle" | "controlXstyle"
>;
type RadioListItemProps = Omit<
  PortRadioListItemProps<never>,
  "description" | "startContent" | "endContent"
> & {
  readonly description?: string | undefined;
  readonly startContent?: string | undefined;
  readonly endContent?: string | undefined;
};

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly RadioList: {
      readonly props: RadioListProps;
      readonly children: readonly NodeOf<"RadioListItem">[];
    };
    readonly RadioListItem: {
      readonly props: RadioListItemProps;
      readonly children: readonly [];
    };
  }
}

type RadioListCase = Partial<Omit<RadioListProps, "props">> & {
  readonly props?: Partial<RadioListProps["props"]> | undefined;
};
const radioList = (
  { props, ...look }: RadioListCase = {},
  items: readonly RadioListItemProps[] = ITEMS,
): Node => ({
  component: "RadioList",
  props: { label: "Plan", ...look, props: { value: "team", ...props } },
  children: items.map((item) => ({
    component: "RadioListItem",
    props: item,
    children: [],
  })),
});
const ITEMS: readonly RadioListItemProps[] = [
  { value: "free", label: "Free" },
  { value: "team", label: "Team" },
  { value: "enterprise", label: "Enterprise" },
];
const SIZES = ["sm", "md"] as const satisfies readonly RadioListSize[];

export const cases: readonly Case[] = [
  ...SIZES.map((size) => ({
    id: `radio-list-size-${size}`,
    width: W,
    node: radioList({ size }),
  })),
  {
    id: "radio-list-horizontal",
    width: W,
    node: radioList({ orientation: "horizontal" }),
  },
  {
    id: "radio-list-none-picked",
    width: W,
    node: radioList({ props: { value: null } }),
  },
  {
    id: "radio-list-description",
    width: W,
    node: radioList({ description: "Billed monthly", isRequired: true }, [
      { value: "free", label: "Free", description: "Up to 3 projects" },
      {
        value: "team",
        label: "Team",
        description: "Unlimited projects and a shared workspace for everyone",
      },
    ]),
  },
  {
    id: "radio-list-optional-label-hidden",
    width: W,
    node: radioList({ isOptional: true, isLabelHidden: true }),
  },
  {
    id: "radio-list-item-disabled",
    width: W,
    node: radioList({}, [
      ...ITEMS.slice(0, 2),
      { value: "enterprise", label: "Enterprise", disabled: true },
    ]),
  },
  {
    id: "radio-list-disabled",
    width: W,
    node: radioList({ props: { disabled: true } }),
  },
  {
    // The message is the group's `title`, which no screenshot shows.
    id: "radio-list-disabled-message",
    width: W,
    node: radioList({
      props: { disabled: true },
      disabledMessage: "Plans are locked",
    }),
  },
  {
    id: "radio-list-width",
    width: W,
    node: radioList({ width: 200, description: "Billed monthly" }, [
      {
        value: "team",
        label: "Team",
        description: "Unlimited projects and a shared workspace for everyone",
      },
    ]),
  },
  {
    id: "radio-list-item-align-first-line",
    width: W,
    node: radioList({}, [
      {
        value: "free",
        label: "Free",
        description: "Up to 3 projects",
        startContent: "★",
        endContent: "$0",
        align: "first-line",
      },
      {
        value: "team",
        label: "Team",
        description: "Unlimited projects",
        endContent: "$12",
        align: "first-line",
      },
    ]),
  },
  ...(["warning", "success"] as const).map((type) => ({
    id: `radio-list-status-${type}`,
    width: W,
    node: radioList({ status: { type, message: `The ${type} message` } }),
  })),
  {
    id: "radio-list-status-error",
    width: W,
    node: radioList({ props: { invalid: true }, error: "Pick a plan" }),
  },
  {
    id: "radio-list-start-end-content-align-start",
    width: W,
    node: radioList({}, [
      {
        value: "free",
        label: "Free",
        description: "Up to 3 projects",
        startContent: "★",
        endContent: "$0",
        align: "start",
      },
      { value: "team", label: "Team", endContent: "$12" },
    ]),
  },
  ...STATES.map((pseudo) => ({
    // Focus lands on the picked radio, the group's one tab stop; a pointer
    // presses one that is not picked.
    id: `radio-list-${pseudo}`,
    width: W,
    node: ringRoom(radioList()),
    state: { pseudo, target: pseudo === "focus-visible" ? "Team" : "Free" },
  })),
];
