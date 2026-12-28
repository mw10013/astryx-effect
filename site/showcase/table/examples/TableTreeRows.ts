import { pixel, proportional, Table } from "astryx-effect/Table.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

interface Budget {
  readonly id: string;
  readonly name: string;
  readonly budget: number;
  readonly spent: number;
  readonly children?: readonly Budget[];
}

const BUDGETS: readonly Budget[] = [
  {
    id: "engineering",
    name: "Engineering",
    budget: 840_000,
    spent: 512_400,
    children: [
      {
        id: "platform",
        name: "Platform",
        budget: 520_000,
        spent: 331_900,
        children: [
          {
            id: "cloud",
            name: "Cloud hosting",
            budget: 310_000,
            spent: 214_700,
          },
          {
            id: "tools",
            name: "Developer tools",
            budget: 210_000,
            spent: 117_200,
          },
        ],
      },
      { id: "mobile", name: "Mobile", budget: 320_000, spent: 180_500 },
    ],
  },
  {
    id: "marketing",
    name: "Marketing",
    budget: 260_000,
    spent: 198_300,
    children: [
      { id: "events", name: "Events", budget: 140_000, spent: 121_000 },
      { id: "content", name: "Content", budget: 120_000, spent: 77_300 },
    ],
  },
  { id: "legal", name: "Legal", budget: 90_000, spent: 31_800 },
];

const dollars = (amount: number) => `$${amount.toLocaleString("en-US")}`;

const TableTreeRowsMessage = UiSchema.TaggedEnum({
  ChangedExpanded: { expandedKeys: Schema.Array(Schema.String) },
});

export const TableTreeRows = Html.component({
  name: "TableTreeRows",
  model: Schema.Struct({ expandedKeys: Schema.Array(Schema.String) }),
  message: TableTreeRowsMessage,
}).make({
  init: () => ({ expandedKeys: ["engineering", "platform"] }),
  update: ($, { expandedKeys }) =>
    $.evolve({ expandedKeys: () => expandedKeys }),
  view: (h, model) =>
    Table(h, {
      data: BUDGETS,
      idKey: "id",
      "aria-label": "Budget by department",
      tree: {
        expandedKeys: model.expandedKeys,
        onExpandedKeysChange: (expandedKeys) =>
          TableTreeRowsMessage.ChangedExpanded({ expandedKeys }),
        getRowLabel: ({ name }) => name,
        hasExpandAllControl: true,
      },
      columns: [
        {
          key: "name",
          header: "Department",
          width: proportional(1, { minWidth: 200 }),
        },
        {
          key: "budget",
          header: "Budget",
          width: pixel(112),
          align: "end",
          renderCell: ({ budget }) => dollars(budget),
        },
        {
          key: "spent",
          header: "Spent",
          width: pixel(112),
          align: "end",
          renderCell: ({ spent }) => dollars(spent),
        },
      ],
    }),
});
