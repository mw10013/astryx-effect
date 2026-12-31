import type {
  FilterValue,
  OperatorValue,
} from "#astryx-effect/powerSearchConfig.ts";
import type { PowerSearchEditorProps as PortEditorProps } from "#astryx-effect/PowerSearchFilterEditor.ts";
import type { Case, ExpectedDiff, Node } from "#parity/cases.ts";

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

const FIELD_FOCUS =
  "Astryx focuses the calendar button first; the port focuses the text field, so that a person can type at once";
const NUMERIC_AND_FOCUS = `The kit's DateField shows the locale's numeric date, 03/09/2026, where Astryx's field shows its long format, March 9, 2026. ${FIELD_FOCUS}`;

const DECLARED: Readonly<Record<string, ExpectedDiff>> = {
  date: {
    reason: NUMERIC_AND_FOCUS,
    differences: [
      'text "March 9, 2026": words, "03/09/2026" in the port',
      "date-input button: only Astryx draws it",
    ],
  },
  "date-empty": {
    reason: FIELD_FOCUS,
    differences: ["date-input button: only Astryx draws it"],
  },
  "date-time": {
    reason: NUMERIC_AND_FOCUS,
    differences: [
      'text "March 9, 2026": words, "03/09/2026" in the port',
      "date-input button: only Astryx draws it",
    ],
  },
  "date-time-empty": {
    reason: FIELD_FOCUS,
    differences: ["date-input button: only Astryx draws it"],
  },
  "date-range": {
    reason: FIELD_FOCUS,
    differences: ["date-range-input button: only Astryx draws it"],
  },
  "date-range-empty": {
    reason: FIELD_FOCUS,
    differences: ["date-range-input button: only Astryx draws it"],
  },
  "enum-list-empty": {
    reason:
      "Astryx's list opens on focus; the kit's opens on a press or a key. While Astryx's list is open, it covers the Cancel and Apply buttons' labels.",
    differences: [
      'popover "Open": only Astryx draws it',
      'text "Cancel": only the port draws it',
      'text "Apply": only the port draws it',
    ],
  },
  "string-search": {
    reason:
      "Astryx shows the current value as a token; the kit's combobox shows it as text",
    differences: [
      'text "Ann": font size, 12px in Astryx, 14px in the port',
      'text "Ann": font weight, 500 in Astryx, 400 in the port',
      'token "Ann": only Astryx draws it',
      'text "Ann": place',
    ],
  },
  "time-empty": {
    reason:
      "The kit's pattern, hh:mm am, is the focused empty time box's hint, where Astryx's is e.g., 2:30 PM",
    differences: ['text "e.g., 2:30 PM": words, "hh:mm am" in the port'],
  },
};

export const cases: readonly Case[] = [
  ...KINDS.flatMap(([kind, operator, value]) => [
    {
      id: `power-search-filter-editor-${kind}-empty`,
      width: W,
      node: editor(operator),
      expectedDiff: DECLARED[`${kind}-empty`],
    },
    {
      id: `power-search-filter-editor-${kind}`,
      width: W,
      node: editor(operator, value),
      expectedDiff: DECLARED[kind],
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
    expectedDiff: {
      reason:
        "Both editors disable the field. Astryx uses aria-disabled and keeps the focus ring. The kit's Input uses native disabled, so the field skips focus.",
      differences: [
        'text-input "roof": border color, #878787 in Astryx, #373737 in the port',
        'text-input "roof": shadow, inset 0 0 0 2 #181818 in Astryx, none in the port',
      ],
      lightDifferences: [
        'text-input "roof": border color, #8d8d8d in Astryx, #eaeaea in the port',
        'text-input "roof": shadow, inset 0 0 0 2 #f8f8f8 in Astryx, none in the port',
      ],
    },
  },
];
