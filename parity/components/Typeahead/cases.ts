import { Search as SearchSvg, User as UserSvg } from "lucide-static";

import { svg } from "#astryx-effect/glyph.ts";
import type {
  TypeaheadOptions as PortTypeaheadOptions,
  TypeaheadSize,
} from "#astryx-effect/Typeahead.ts";
import type { Case, Node } from "#parity/cases.ts";
import { ringRoom, STATES, vstack, W } from "#parity/shared/cases.ts";

const Search = svg(SearchSvg);

// Without `onEmit` and `key`, which each host wires on its own, and the
// StyleX styles.
type TypeaheadProps = Omit<
  PortTypeaheadOptions<never>,
  "key" | "onEmit" | "containerXstyle" | "controlXstyle"
>;

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly Typeahead: {
      readonly props: TypeaheadProps;
      readonly children: readonly [];
    };
  }
}

type TypeaheadCase = Partial<Omit<TypeaheadProps, "props">> & {
  readonly props?: Partial<TypeaheadProps["props"]> | undefined;
};
const SETTINGS = [
  { value: "username", label: "Username" },
  { value: "email", label: "Email address" },
  { value: "password", label: "Change password" },
  {
    value: "two-factor",
    label: "Two-Factor Authentication, for every sign-in",
  },
];
const PEOPLE: TypeaheadProps["props"]["items"] = [
  {
    value: "ada",
    label: "Ada",
    group: "Design",
    icon: svg(UserSvg),
    description: "Leads the type team and the marketing site's redesign",
  },
  { value: "alan", label: "Alan", group: "Research", description: "Away" },
  { value: "all", label: "All", icon: svg(UserSvg) },
  { value: "grace", label: "Grace", group: "Design", disabled: true },
];
const typeahead = ({ props, ...look }: TypeaheadCase = {}): Node => ({
  component: "Typeahead",
  props: {
    label: "Setting",
    ...look,
    props: {
      items: SETTINGS,
      value: null,
      placeholder: "Search settings...",
      ...props,
    },
  },
  children: [],
});
const TYPEAHEAD_SIZES = [
  "sm",
  "md",
  "lg",
] as const satisfies readonly TypeaheadSize[];

export const cases: readonly Case[] = [
  ...TYPEAHEAD_SIZES.map((size) => ({
    id: `typeahead-size-${size}`,
    width: W,
    node: typeahead({ size }),
  })),
  ...TYPEAHEAD_SIZES.map((size) => ({
    // The selected value is a token over the input, with the clear button.
    id: `typeahead-value-${size}`,
    width: W,
    node: typeahead({ size, props: { value: "email" } }),
  })),
  {
    id: "typeahead-status-attached-error",
    width: W,
    node: typeahead({ props: { invalid: true }, error: "The error message" }),
  },
  {
    id: "typeahead-status-detached-warning",
    width: W,
    node: typeahead({
      status: { type: "warning", message: "The warning message" },
      statusVariant: "detached",
    }),
  },
  {
    id: "typeahead-start-icon",
    width: W,
    node: typeahead({ startIcon: Search }),
  },
  {
    id: "typeahead-no-clear",
    width: W,
    node: typeahead({ hasClear: false, props: { value: "email" } }),
  },
  {
    id: "typeahead-disabled",
    width: W,
    node: typeahead({ props: { disabled: true } }),
  },
  {
    id: "typeahead-width",
    width: W,
    node: typeahead({ width: 200 }),
  },
  {
    // A long value is cut before the clear button.
    id: "typeahead-long",
    width: 200,
    node: typeahead({ props: { value: "two-factor" } }),
    expectedDiff: {
      reason:
        "Astryx's token is a button whose box clips the label before its ellipsis; the port's token is static, so its label ellipsizes",
      differences: [
        'text "Two-Factor Authentication, for every sig": cut, cut (clip) in Astryx, cut (ellipsis) in the port',
      ],
    },
  },
  ...TYPEAHEAD_SIZES.map((size) => ({
    // Typing opens the matches under the field, the first one highlighted.
    id: `typeahead-open-${size}`,
    width: W,
    node: vstack({ padding: 10, hAlign: "start" }, typeahead({ size })),
    state: {
      pseudo: "focus-visible" as const,
      target: "Setting",
      opensPopover: true,
      key: "s",
    },
  })),
  ...(
    [
      // A query that matches nothing shows the empty text.
      ["typeahead-empty-search-text", { emptySearchText: "No setting" }, "q"],
      // Every entry matches "s"; the menu shows two.
      ["typeahead-limit", { props: { limit: 2 } }, "s"],
    ] as const
  ).map(([id, look, key]) => ({
    id,
    width: W,
    node: vstack({ padding: 10, hAlign: "start" }, typeahead(look)),
    state: {
      pseudo: "focus-visible" as const,
      target: "Setting",
      opensPopover: true,
      key,
    },
  })),
  ...TYPEAHEAD_SIZES.map((size) => ({
    id: `typeahead-open-items-${size}`,
    width: W,
    node: vstack(
      { padding: 10, hAlign: "start" },
      typeahead({ size, props: { items: PEOPLE } }),
    ),
    state: {
      pseudo: "focus-visible" as const,
      target: "Setting",
      opensPopover: true,
      key: "a",
    },
  })),
  ...STATES.map((pseudo) => ({
    id: `typeahead-${pseudo}`,
    width: W,
    node: ringRoom(typeahead()),
    state: { pseudo, target: "Setting" },
  })),
  {
    // The field low in the viewport: the matches fit below but end within
    // Astryx's 16px gutter from the viewport's bottom, so Astryx flips them
    // above.
    id: "typeahead-open-flip",
    width: W,
    node: vstack(
      { padding: 10, hAlign: "start" },
      vstack({ height: 538 }),
      typeahead(),
    ),
    state: {
      pseudo: "focus-visible",
      target: "Setting",
      opensPopover: true,
      key: "s",
    },
  },
];
