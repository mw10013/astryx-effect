import type { ButtonVariant } from "#astryx-effect/Button.ts";
import type { BuiltInIconName } from "#astryx-effect/Icon.ts";
import type {
  InputGroupSize,
  InputGroupProps as PortInputGroupProps,
} from "#astryx-effect/InputGroup.ts";
import type { Case, Node } from "#parity/cases.ts";
import { ringRoom, STATES, W } from "#parity/shared/cases.ts";

// Without the StyleX styles, with the row's members as data, since each
// host draws them in its own way.
type InputGroupProps = Omit<PortInputGroupProps, "xstyle"> & {
  readonly members: readonly InputGroupMemberNode[];
};

/** An option of a select member. */
interface Option {
  readonly value: string;
  readonly label: string;
}

/**
 * A member of the row, which each host draws as its own component. Dates
 * and times are left empty, since each side writes a value its own way.
 */
export type InputGroupMemberNode =
  | { readonly kind: "text"; readonly text: string }
  | { readonly kind: "icon"; readonly icon: BuiltInIconName }
  | { readonly kind: "number"; readonly label: string; readonly value: number }
  | {
      readonly kind: "selector";
      readonly label: string;
      readonly options: readonly Option[];
      readonly value: string;
    }
  | {
      readonly kind: "multi-selector";
      readonly label: string;
      readonly options: readonly Option[];
      readonly value: readonly string[];
    }
  | {
      readonly kind: "typeahead";
      readonly label: string;
      readonly options: readonly Option[];
      readonly placeholder: string;
    }
  | { readonly kind: "date"; readonly label: string }
  | { readonly kind: "time"; readonly label: string }
  | {
      readonly kind: "input";
      readonly label: string;
      readonly value: string;
      readonly placeholder?: string | undefined;
    }
  | {
      readonly kind: "button";
      readonly label: string;
      readonly variant?: ButtonVariant | undefined;
    };

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly InputGroup: {
      readonly props: InputGroupProps;
      readonly children: readonly [];
    };
  }
}

const text = (value: string): InputGroupMemberNode => ({
  kind: "text",
  text: value,
});
const input = (
  look: Partial<
    Omit<Extract<InputGroupMemberNode, { kind: "input" }>, "kind">
  > = {},
): InputGroupMemberNode => ({
  kind: "input",
  label: "Amount",
  value: "42.00",
  ...look,
});
const button = (
  label: string,
  variant?: ButtonVariant,
): InputGroupMemberNode => ({ kind: "button", label, variant });

type InputGroupCase = Partial<Omit<InputGroupProps, "props" | "members">> & {
  readonly props?: InputGroupProps["props"] | undefined;
};
const inputGroup = (
  members: readonly InputGroupMemberNode[],
  { props, ...look }: InputGroupCase = {},
): Node => ({
  component: "InputGroup",
  props: { label: "Price", ...look, props: { ...props }, members },
  children: [],
});

const INPUT_GROUP_SIZES = [
  "sm",
  "md",
  "lg",
] as const satisfies readonly InputGroupSize[];

const SEARCH = [
  input({ label: "Query", value: "", placeholder: "Search" }),
  button("Search"),
];

const STATUSES: readonly Option[] = [
  { value: "open", label: "Open" },
  { value: "closed", label: "Closed" },
  { value: "draft", label: "Draft" },
];

/**
 * Each input that joins a group besides `TextInput`, under its group label
 * after its text addon.
 */
const MEMBERS: readonly {
  readonly id: string;
  readonly label: string;
  readonly addon: string;
  readonly member: InputGroupMemberNode;
}[] = [
  {
    id: "number",
    label: "Price",
    addon: "$",
    member: { kind: "number", label: "Amount", value: 42 },
  },
  {
    id: "selector",
    label: "Filter",
    addon: "Status",
    member: {
      kind: "selector",
      label: "Status",
      options: STATUSES,
      value: "open",
    },
  },
  {
    id: "multi-selector",
    label: "Filter",
    addon: "Statuses",
    member: {
      kind: "multi-selector",
      label: "Statuses",
      options: STATUSES,
      value: ["open", "draft"],
    },
  },
  {
    id: "typeahead",
    label: "Filter",
    addon: "Status",
    member: {
      kind: "typeahead",
      label: "Status",
      options: STATUSES,
      placeholder: "Search statuses",
    },
  },
  {
    id: "date",
    label: "Due",
    addon: "On",
    member: { kind: "date", label: "Date" },
  },
  {
    id: "time",
    label: "Due",
    addon: "At",
    member: { kind: "time", label: "Time" },
  },
];

export const cases: readonly Case[] = [
  {
    id: "input-group-prefix",
    width: W,
    node: inputGroup([text("$"), input()]),
  },
  {
    id: "input-group-suffix",
    width: W,
    node: inputGroup([input(), text("kg")]),
  },
  {
    id: "input-group-prefix-suffix",
    width: W,
    node: inputGroup([
      text("https://"),
      input({ label: "Domain", value: "example" }),
      text(".com"),
    ]),
  },
  {
    id: "input-group-button",
    width: W,
    node: inputGroup(SEARCH, { label: "Search" }),
  },
  {
    id: "input-group-button-primary",
    width: W,
    node: inputGroup(
      [input({ label: "Query", value: "shirts" }), button("Search", "primary")],
      { label: "Search" },
    ),
  },
  ...MEMBERS.map(({ id, label, addon, member }) => ({
    id: `input-group-member-${id}`,
    width: W,
    node: inputGroup([text(addon), member, button("Apply")], { label }),
  })),
  {
    id: "input-group-member-selector-lg",
    width: W,
    node: inputGroup(
      [
        text("Status"),
        { kind: "selector", label: "Status", options: STATUSES, value: "open" },
        button("Apply"),
      ],
      { label: "Filter", size: "lg" },
    ),
  },
  {
    id: "input-group-icon",
    width: W,
    node: inputGroup(
      [
        { kind: "icon", icon: "search" },
        input({ label: "Query", value: "", placeholder: "Search" }),
      ],
      { label: "Search" },
    ),
  },
  {
    id: "input-group-filter-bar",
    width: W,
    node: inputGroup(
      [
        {
          kind: "selector",
          label: "Status",
          options: STATUSES,
          value: "open",
        },
        input({ label: "Query", value: "", placeholder: "Search issues" }),
        button("Search", "primary"),
      ],
      { label: "Search issues", isLabelHidden: true },
    ),
  },
  {
    id: "input-group-member-disabled",
    width: W,
    node: inputGroup(
      [
        text("Status"),
        { kind: "selector", label: "Status", options: STATUSES, value: "open" },
        button("Apply"),
      ],
      { label: "Filter", props: { disabled: true } },
    ),
  },
  {
    id: "input-group-button-first",
    width: W,
    node: inputGroup([button("Copy"), input()]),
  },
  ...INPUT_GROUP_SIZES.map((size) => ({
    id: `input-group-size-${size}`,
    width: W,
    node: inputGroup([text("$"), input(), button("Apply")], { size }),
  })),
  {
    id: "input-group-disabled",
    width: W,
    node: inputGroup([text("$"), input(), button("Apply")], {
      props: { disabled: true },
    }),
  },
  ...(["warning", "success"] as const).map((type) => ({
    id: `input-group-status-${type}`,
    width: W,
    node: inputGroup([text("$"), input()], {
      status: { type, message: `The ${type} message` },
    }),
  })),
  {
    id: "input-group-status-error",
    width: W,
    node: inputGroup([text("$"), input()], {
      props: { invalid: true },
      error: "Enter a price",
    }),
  },
  {
    id: "input-group-description",
    width: W,
    node: inputGroup([text("$"), input()], {
      description: "Before tax",
      isRequired: true,
    }),
  },
  {
    id: "input-group-optional",
    width: W,
    node: inputGroup([text("$"), input()], { isOptional: true }),
  },
  {
    id: "input-group-label-hidden",
    width: W,
    node: inputGroup([text("$"), input()], { isLabelHidden: true }),
  },
  ...STATES.flatMap((pseudo) => [
    {
      id: `input-group-input-${pseudo}`,
      width: W,
      node: ringRoom(inputGroup(SEARCH, { label: "Search" })),
      state: { pseudo, target: "Search Query" },
    },
    {
      id: `input-group-button-${pseudo}`,
      width: W,
      node: ringRoom(inputGroup(SEARCH, { label: "Search" })),
      state: { pseudo, target: "Search" },
    },
  ]),
];
