import type {
  PowerSearchOptions as PortPowerSearchOptions,
  PowerSearchConfig,
  PowerSearchFilter,
} from "#astryx-effect/PowerSearch.ts";
import type { TokenSize } from "#astryx-effect/Token.ts";
import type { Case, Node } from "#parity/cases.ts";
import { ringRoom, STATES, vstack } from "#parity/shared/cases.ts";

// Without `onEmit` and `key`, which each host wires on its own, and the
// StyleX styles.
type PowerSearchProps = Omit<
  PortPowerSearchOptions<never>,
  "key" | "onEmit" | "xstyle" | "components"
>;

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly PowerSearch: {
      readonly props: PowerSearchProps;
      readonly children: readonly [];
    };
  }
}

const W = 560;

const CONFIG: PowerSearchConfig = {
  name: "Orders",
  fields: [
    {
      key: "title",
      label: "Title",
      description: "The words on the order",
      operators: [
        { key: "contains", label: "contains", value: { type: "string" } },
        { key: "empty", label: "is empty", value: { type: "empty" } },
      ],
    },
    {
      key: "status",
      label: "Status",
      group: "Progress",
      operators: [
        {
          key: "is",
          label: "is",
          value: {
            type: "enum",
            values: [
              { value: "open", label: "Open" },
              { value: "done", label: "Done" },
            ],
          },
        },
      ],
    },
    {
      key: "total",
      label: "Total",
      group: "Progress",
      operators: [
        {
          key: "over",
          label: "is over",
          value: { type: "float", units: "USD" },
        },
      ],
    },
    {
      key: "tags",
      label: "Tags",
      operators: [
        { key: "any", label: "is any of", value: { type: "string_list" } },
      ],
    },
    {
      key: "group",
      label: "Group",
      operators: [{ key: "all", label: "all of", value: { type: "nested" } }],
    },
  ],
};

const OPEN: PowerSearchFilter = {
  field: "status",
  operator: "is",
  value: { type: "enum", value: "open" },
};
const OVER: PowerSearchFilter = {
  field: "total",
  operator: "over",
  value: { type: "float", value: 1250.5 },
};
const FILTERS: readonly PowerSearchFilter[] = [OPEN, OVER];
const MANY: readonly PowerSearchFilter[] = [
  ...FILTERS,
  { field: "title", operator: "empty", value: { type: "empty" } },
  {
    field: "title",
    operator: "contains",
    value: {
      type: "string",
      value: "a long title that runs well past what a token has room for",
    },
  },
  {
    field: "tags",
    operator: "any",
    value: { type: "string_list", value: ["red", "green", "blue"] },
  },
  {
    field: "group",
    operator: "all",
    value: { type: "nested", value: FILTERS },
  },
];

type PowerSearchCase = Partial<Omit<PowerSearchProps, "props">> & {
  readonly props?: Partial<PowerSearchProps["props"]> | undefined;
};
const powerSearch = ({ props, ...look }: PowerSearchCase = {}): Node => ({
  component: "PowerSearch",
  props: {
    config: CONFIG,
    label: "Orders",
    ...look,
    props: { filters: FILTERS, ...props },
  },
  children: [],
});

const sheets = (look?: PowerSearchCase) =>
  powerSearch({ ...look, presentation: "bottom-sheet" });

const SIZES = ["sm", "md", "lg"] as const satisfies readonly TokenSize[];
const empty = { filters: [] };
const typed = (key: string) => ({
  pseudo: "focus-visible" as const,
  target: "Orders",
  opensPopover: true,
  key,
});

export const cases: readonly Case[] = [
  ...SIZES.map((size) => ({
    id: `power-search-empty-${size}`,
    width: W,
    node: powerSearch({ size, props: empty }),
  })),
  ...SIZES.map((size) => ({
    id: `power-search-tokens-${size}`,
    width: W,
    node: powerSearch({ size }),
  })),
  {
    // Every kind of text a token has, over several rows.
    id: "power-search-wrap",
    width: W,
    node: powerSearch({ props: { filters: MANY } }),
  },
  {
    id: "power-search-max-token-length",
    width: W,
    node: powerSearch({ props: { filters: MANY }, maxTokenLength: 24 }),
  },
  {
    id: "power-search-no-clear",
    width: W,
    node: powerSearch({ hasClear: false }),
  },
  ...SIZES.map((size) => ({
    id: `power-search-result-count-${size}`,
    width: W,
    node: powerSearch({ size, resultCount: 1234 }),
  })),
  {
    id: "power-search-end-content",
    width: W,
    node: powerSearch({ resultCount: "2 of 9", endContent: "Saved" }),
  },
  {
    id: "power-search-label",
    width: W,
    node: powerSearch({ isLabelHidden: false }),
  },
  {
    id: "power-search-start-icon",
    width: W,
    node: powerSearch({ startIcon: "search", props: empty }),
  },
  {
    id: "power-search-read-only-filter",
    width: W,
    node: powerSearch({
      props: { filters: [{ ...OPEN, isReadOnly: true }, OVER] },
    }),
  },
  {
    id: "power-search-read-only",
    width: W,
    node: powerSearch({ props: { readOnly: true } }),
  },
  {
    id: "power-search-disabled",
    width: W,
    node: powerSearch({ props: { disabled: true } }),
  },
  {
    id: "power-search-error",
    width: W,
    node: powerSearch({ props: { invalid: true }, error: "Pick a status" }),
  },
  {
    id: "power-search-warning-detached",
    width: W,
    node: powerSearch({
      status: { type: "warning", message: "Results may be old" },
      statusVariant: "detached",
    }),
  },
  ...STATES.map((pseudo) => ({
    id: `power-search-${pseudo}`,
    width: W,
    node: ringRoom(powerSearch()),
    state: { pseudo, target: "Orders" },
    expectedDiff:
      pseudo === "focus-visible"
        ? {
            reason: "Astryx's list opens on focus; the kit's on a press or key",
          }
        : undefined,
  })),
  ...SIZES.map((size) => ({
    // Rows with a type's icon, a description and a match in the middle.
    id: `power-search-open-${size}`,
    width: W,
    node: vstack(
      { padding: 10, height: 360 },
      powerSearch({ size, props: empty }),
    ),
    state: typed("t"),
  })),
  {
    // Every field under its group's heading.
    id: "power-search-browse",
    width: W,
    node: vstack({ padding: 10, height: 360 }, powerSearch({ props: empty })),
    state: typed("ArrowDown"),
    expectedDiff: {
      reason:
        "Astryx's list opens on focus, so the key goes on to its second row; it opens the kit's list at the first",
    },
  },
  {
    id: "power-search-menu-width",
    width: W,
    node: vstack(
      { padding: 10, height: 360 },
      powerSearch({ props: empty, menuWidth: 240 }),
    ),
    state: typed("t"),
  },
  {
    id: "power-search-editor",
    width: W,
    node: vstack(
      { padding: 10, height: 360 },
      powerSearch({ hasClear: false }),
    ),
    state: {
      pseudo: "focus-visible",
      target: "Status: is Open",
      opensPopover: true,
      key: "Enter",
    },
    expectedDiff: {
      reason:
        "Astryx's list, which opens on focus, stays open behind the editor",
    },
  },
  ...SIZES.flatMap((size) => [
    {
      id: `power-search-sheet-empty-${size}`,
      width: W,
      node: sheets({ size, props: empty }),
    },
    {
      id: `power-search-sheet-tokens-${size}`,
      width: W,
      node: sheets({ size, resultCount: 1234 }),
    },
  ]),
  {
    id: "power-search-sheet-wrap",
    width: 358,
    node: sheets({ startIcon: "search", props: { filters: MANY } }),
  },
  {
    id: "power-search-sheet-disabled",
    width: W,
    node: sheets({ props: { disabled: true } }),
  },
  {
    id: "power-search-sheet-error",
    width: W,
    node: sheets({ props: { invalid: true }, error: "Pick a status" }),
  },
  {
    id: "power-search-sheet-focus-visible",
    width: W,
    node: ringRoom(sheets({ props: empty })),
    state: { pseudo: "focus-visible", target: "Orders Search…" },
  },
  ...(
    [
      ["fields", "Orders Search…", empty],
      ["filters", "Orders Status: is Open", { filters: [OPEN] }],
    ] as const
  ).map(([name, target, props]) => ({
    id: `power-search-sheet-${name}`,
    width: 358,
    viewport: 390,
    node: vstack({ padding: 10, height: 360 }, sheets({ props })),
    state: {
      pseudo: "focus-visible" as const,
      target,
      opensPopover: true,
      key: "Enter",
    },
  })),
];
