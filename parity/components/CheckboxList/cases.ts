import type {
  CheckboxListDensity,
  CheckboxListItemProps as PortCheckboxListItemProps,
  CheckboxListProps as PortCheckboxListProps,
} from "#astryx-effect/CheckboxList.ts";
import type { Case, Node, NodeOf } from "#parity/cases.ts";
import { ringRoom, STATES, W } from "#parity/shared/cases.ts";

// Without `onEmit` and `key`, which each host wires on its own, and the
// StyleX styles; text slots.
type CheckboxListProps = Omit<
  PortCheckboxListProps<never>,
  "onEmit" | "key" | "containerXstyle" | "controlXstyle"
>;
type CheckboxListItemProps = Omit<
  PortCheckboxListItemProps<never>,
  "label" | "description" | "endContent"
> & {
  readonly label: string;
  readonly isLabelNode?: boolean | undefined;
  readonly description?: string | undefined;
  readonly endContent?: string | undefined;
};

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly CheckboxList: {
      readonly props: CheckboxListProps;
      readonly children: readonly NodeOf<"CheckboxListItem">[];
    };
    readonly CheckboxListItem: {
      readonly props: CheckboxListItemProps;
      readonly children: readonly [];
    };
  }
}

type CheckboxListCase = Partial<Omit<CheckboxListProps, "props">> & {
  readonly props?: Partial<CheckboxListProps["props"]> | undefined;
};
const checkboxList = (
  { props, ...look }: CheckboxListCase = {},
  items: readonly CheckboxListItemProps[] = ITEMS,
): Node => ({
  component: "CheckboxList",
  props: {
    label: "Notifications",
    ...look,
    props: { value: ["email"], ...props },
  },
  children: items.map((item) => ({
    component: "CheckboxListItem",
    props: item,
    children: [],
  })),
});
const ITEMS: readonly CheckboxListItemProps[] = [
  { value: "email", label: "Email" },
  { value: "push", label: "Push" },
  { value: "sms", label: "SMS" },
];
const DENSITIES = [
  "compact",
  "balanced",
  "spacious",
] as const satisfies readonly CheckboxListDensity[];

export const cases: readonly Case[] = [
  {
    id: "checkbox-list-help-or-busy",
    width: W,
    node: checkboxList({}, [
      { value: "email", label: "Email", isLoading: true },
    ]),
  },
  ...DENSITIES.map((density) => ({
    id: `checkbox-list-density-${density}`,
    width: W,
    node: checkboxList({ density }),
  })),
  {
    id: "checkbox-list-dividers",
    width: W,
    node: checkboxList({ hasDividers: true }),
  },
  {
    id: "checkbox-list-description",
    width: W,
    node: checkboxList(
      { description: "Where we reach you", isRequired: true },
      [
        { value: "email", label: "Email", description: "A daily digest" },
        {
          value: "push",
          label: "Push",
          description: "A description long enough that the row cuts it short",
        },
      ],
    ),
  },
  {
    id: "checkbox-list-optional-label-hidden",
    width: W,
    node: checkboxList({ isOptional: true, isLabelHidden: true }),
  },
  {
    id: "checkbox-list-item-disabled",
    width: W,
    node: checkboxList({ props: { value: ["email", "sms"] } }, [
      ...ITEMS.slice(0, 2),
      { value: "sms", label: "SMS", disabled: true },
    ]),
  },
  {
    id: "checkbox-list-disabled",
    width: W,
    node: checkboxList({ props: { disabled: true } }),
  },
  {
    id: "checkbox-list-read-only",
    width: W,
    node: checkboxList({ props: { readOnly: true } }),
  },
  ...(["warning", "success"] as const).map((type) => ({
    id: `checkbox-list-status-${type}`,
    width: W,
    node: checkboxList({ status: { type, message: `The ${type} message` } }),
  })),
  {
    id: "checkbox-list-status-error",
    width: W,
    node: checkboxList({
      props: { invalid: true },
      error: "Pick at least one",
    }),
  },
  {
    id: "checkbox-list-parent",
    width: W,
    node: checkboxList({}, [
      { value: "all", label: "All channels", parent: true },
      ...ITEMS,
    ]),
  },
  {
    id: "checkbox-list-end-content-align-start",
    width: W,
    node: checkboxList({}, [
      {
        value: "email",
        label: "Email",
        description: "A daily digest",
        endContent: "Daily",
        align: "start",
      },
      { value: "push", label: "Push", endContent: "Live" },
    ]),
  },
  {
    id: "checkbox-list-label-node",
    width: W,
    node: checkboxList({}, [
      {
        value: "email",
        label: "A label long enough that its row wraps it onto a second line",
        isLabelNode: true,
        align: "first-line",
        endContent: "Daily",
      },
      {
        value: "push",
        label: "A label long enough that its row cuts it short",
      },
    ]),
  },
  { id: "checkbox-list-width", width: W, node: checkboxList({ width: 200 }) },
  {
    id: "checkbox-list-end-content",
    width: W,
    node: checkboxList({}, [
      {
        value: "email",
        label: "Email",
        description: "A daily digest",
        endContent: "Daily",
      },
      { value: "push", label: "Push", endContent: "Live" },
    ]),
  },
  ...STATES.map((pseudo) => ({
    id: `checkbox-list-${pseudo}`,
    width: W,
    node: ringRoom(checkboxList()),
    state: { pseudo, target: "Push" },
  })),
];
