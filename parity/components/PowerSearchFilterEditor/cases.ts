import type {
  FilterValue,
  OperatorValue,
} from "#astryx-effect/powerSearchConfig.ts";
import type { PowerSearchEditorProps as PortEditorProps } from "#astryx-effect/PowerSearchFilterEditor.ts";
import type { Case, Node } from "#parity/cases.ts";

// Without the messages, which each host wires on its own.
type EditorProps = Omit<
  PortEditorProps<never>,
  "onSave" | "onCancel" | "onSearch"
>;

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly PowerSearchFilterEditor: {
      readonly props: EditorProps;
      readonly children: readonly [];
    };
  }
}

const W = 480;

const VALUES = [
  { value: "open", label: "Open" },
  { value: "done", label: "Done" },
];
const ITEMS = [
  { id: "ann", label: "Ann" },
  { id: "bob", label: "Bob" },
];

const editor = (
  operator: OperatorValue,
  value?: FilterValue,
  look: Partial<EditorProps> = {},
): Node => ({
  component: "PowerSearchFilterEditor",
  props: {
    config: {
      name: "Orders",
      fields: [
        {
          key: "field",
          label: "Field",
          operators: [{ key: "is", label: "is", value: operator }],
        },
        {
          key: "title",
          label: "Title",
          operators: [
            { key: "contains", label: "contains", value: { type: "string" } },
          ],
        },
      ],
    },
    filter: { field: "field", operator: "is", value },
    mode: value === undefined ? "create" : "edit",
    saveButtonLabel: "Apply",
    timezoneID: "UTC",
    ...look,
  },
  children: [],
});

/** Every kind of value, empty as it is created and filled as it is edited. */
const KINDS: readonly (readonly [string, OperatorValue, FilterValue])[] = [
  ["string", { type: "string" }, { type: "string", value: "roof" }],
  [
    "string-list",
    { type: "string_list" },
    { type: "string_list", value: ["red", "blue"] },
  ],
  [
    "string-search",
    { type: "string", searchSource: { items: ITEMS } },
    { type: "string", value: "Ann" },
  ],
  ["integer", { type: "integer" }, { type: "integer", value: 3 }],
  [
    "float-units",
    { type: "float", units: "USD" },
    { type: "float", value: 12.5 },
  ],
  ["enum", { type: "enum", values: VALUES }, { type: "enum", value: "open" }],
  [
    "enum-list",
    { type: "enum_list", values: VALUES },
    { type: "enum_list", value: ["open", "done"] },
  ],
  [
    "entity-list",
    { type: "entity_list", searchSource: { items: ITEMS } },
    { type: "entity_list", value: ITEMS },
  ],
  ["time", { type: "time" }, { type: "time", value: "09:30" }],
  [
    "date",
    { type: "date_absolute" },
    { type: "date_absolute", unixSeconds: 1_773_014_400 },
  ],
  [
    "date-time",
    { type: "date_absolute", isDateOnly: false },
    { type: "date_absolute", unixSeconds: 1_773_048_600 },
  ],
  [
    "date-range",
    { type: "date_range" },
    {
      type: "date_range",
      value: {
        start: { type: "ABSOLUTE", unixSeconds: 1_773_014_400 },
        end: { type: "ABSOLUTE", unixSeconds: 1_773_187_200 },
      },
    },
  ],
  [
    "date-relative",
    { type: "date_relative" },
    { type: "date_relative", value: "7d_ago" },
  ],
];

const NUMERIC_TEXT = {
  reason:
    "The kit's DateField shows the locale's numeric date, 03/09/2026, where Astryx's field shows its long format, March 9, 2026",
};

export const cases: readonly Case[] = [
  ...KINDS.flatMap(([kind, operator, value]) => [
    {
      id: `power-search-filter-editor-${kind}-empty`,
      width: W,
      node: editor(operator),
    },
    {
      id: `power-search-filter-editor-${kind}`,
      width: W,
      node: editor(operator, value),
      expectedDiff:
        kind === "date" || kind === "date-time" ? NUMERIC_TEXT : undefined,
    },
  ]),
  {
    id: "power-search-filter-editor-nested",
    width: W,
    node: editor(
      { type: "nested" },
      {
        type: "nested",
        value: [
          {
            field: "title",
            operator: "contains",
            value: { type: "string", value: "roof" },
          },
          {
            field: "field",
            operator: "is",
            value: {
              type: "nested",
              value: [
                {
                  field: "title",
                  operator: "contains",
                  value: { type: "string", value: "gutter" },
                },
              ],
            },
          },
        ],
      },
    ),
  },
  {
    id: "power-search-filter-editor-read-only",
    width: W,
    node: editor(
      { type: "string" },
      { type: "string", value: "roof" },
      {
        isReadOnly: true,
      },
    ),
  },
];
