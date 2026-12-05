import { EmptyState } from "astryx-effect/EmptyState.ts";
import { pixel, proportional, Table } from "astryx-effect/Table.ts";
import { TextInput } from "astryx-effect/TextInput.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const LINES = [
  {
    id: "1",
    description: "Discovery workshop with the product and engineering leads",
    quantity: 8,
    amount: "$1,600.00",
  },
  {
    id: "2",
    description: "Design system audit and component inventory",
    quantity: 12,
    amount: "$2,400.00",
  },
  {
    id: "3",
    description: "Prototype of the onboarding flow",
    quantity: 20,
    amount: "$4,000.00",
  },
  {
    id: "4",
    description: "Usability sessions, five participants",
    quantity: 6,
    amount: "$1,200.00",
  },
];

const TableFilterMessage = UiSchema.TaggedEnum({
  ChangedQuery: { query: Schema.String },
});

export const TableFilter = Html.component({
  name: "TableFilter",
  model: Schema.Struct({ query: Schema.String }),
  message: TableFilterMessage,
}).make({
  init: () => ({ query: "" }),
  update: ($, { query }) => $.evolve({ query: () => query }),
  view: (h, model) => {
    const query = model.query.trim().toLowerCase();
    const rows = LINES.filter(({ description }) =>
      description.toLowerCase().includes(query),
    );
    return VStack(h, { gap: 4, width: "100%" }).children(
      TextInput(h, {
        label: "Filter lines",
        width: 280,
        props: { value: model.query },
        onUpdate: ({ value }) =>
          TableFilterMessage.ChangedQuery({ query: value }),
      }),
      Table(h, {
        data: rows,
        idKey: "id",
        textOverflow: "truncate",
        "aria-label": "Invoice lines",
        emptyState: EmptyState(h, {
          title: "No lines match",
          description: `Nothing contains “${model.query.trim()}”.`,
          isCompact: true,
        }),
        columns: [
          { key: "description", header: "Description", width: proportional(3) },
          { key: "quantity", header: "Hours", width: pixel(80), align: "end" },
          { key: "amount", header: "Amount", width: pixel(120), align: "end" },
        ],
      }),
    );
  },
});
