import { MetadataList } from "astryx-effect/MetadataList.ts";
import { pixel, proportional, Table } from "astryx-effect/Table.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const ORDERS = [
  {
    id: "4821",
    customer: "Northgate Dental Group",
    total: "$1,284.00",
    address: "18 Orchard Row, Leeds",
    carrier: "Tracked, arrives Thursday",
    note: "Deliver to the side entrance",
  },
  {
    id: "4820",
    customer: "Beacon Street Bistro",
    total: "$342.50",
    address: "77 Beacon Street, Boston",
    carrier: "Courier, delivered Monday",
    note: "None",
  },
  {
    id: "4819",
    customer: "Elm & 5th Lofts",
    total: "$96.20",
    address: "501 Elm Street, Denver",
    carrier: "Standard, arrives Friday",
    note: "Call before delivery",
  },
];

const TableRowDetailsMessage = UiSchema.TaggedEnum({
  ChangedExpanded: { expandedKeys: Schema.Array(Schema.String) },
});

export const TableRowDetails = Html.component({
  name: "TableRowDetails",
  model: Schema.Struct({ expandedKeys: Schema.Array(Schema.String) }),
  message: TableRowDetailsMessage,
}).make({
  init: () => ({ expandedKeys: ["4821"] }),
  update: ($, { expandedKeys }) =>
    $.evolve({ expandedKeys: () => expandedKeys }),
  view: (h, model) =>
    Table(h, {
      data: ORDERS,
      idKey: "id",
      hasHover: true,
      "aria-label": "Orders",
      rowExpansion: {
        expandedKeys: model.expandedKeys,
        onExpandedKeysChange: (expandedKeys) =>
          TableRowDetailsMessage.ChangedExpanded({ expandedKeys }),
        getRowLabel: ({ customer }) => customer,
        hasRowClickExpansion: true,
        panelVariant: "muted",
        renderExpanded: ({ id, address, carrier, note }) =>
          MetadataList(h, { label: { width: 72 } }, [
            { label: "Order", children: id },
            { label: "Ship to", children: address },
            { label: "Carrier", children: carrier },
            { label: "Note", children: note },
          ]),
      },
      columns: [
        {
          key: "customer",
          header: "Customer",
          width: proportional(1),
        },
        { key: "total", header: "Total", width: pixel(100), align: "end" },
      ],
    }),
});
