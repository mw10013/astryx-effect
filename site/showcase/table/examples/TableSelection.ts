import { Button } from "astryx-effect/Button.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { pixel, proportional, Table } from "astryx-effect/Table.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

interface Invoice {
  readonly id: string;
  readonly customer: string;
  readonly amount: string;
  readonly status: "Open" | "Paid" | "Void";
}

const INVOICES: readonly Invoice[] = [
  {
    id: "INV-1042",
    customer: "Harborview Grand Hotel",
    amount: "$1,480.00",
    status: "Open",
  },
  {
    id: "INV-1041",
    customer: "Northgate Dental Group",
    amount: "$420.00",
    status: "Open",
  },
  {
    id: "INV-1040",
    customer: "Beacon Street Bistro",
    amount: "$2,150.00",
    status: "Paid",
  },
  {
    id: "INV-1039",
    customer: "Pinnacle Property Mgmt",
    amount: "$310.00",
    status: "Open",
  },
  {
    id: "INV-1038",
    customer: "Elm & 5th Lofts",
    amount: "$760.00",
    status: "Void",
  },
];

const TableSelectionMessage = UiSchema.TaggedEnum({
  ChangedSelection: { selectedKeys: Schema.Array(Schema.String) },
  ClearedSelection: {},
});

export const TableSelection = Html.component({
  name: "TableSelection",
  model: Schema.Struct({ selectedKeys: Schema.Array(Schema.String) }),
  message: TableSelectionMessage,
}).make({
  init: () => ({ selectedKeys: ["INV-1041"] }),
  update: ($, message) =>
    TableSelectionMessage.match(message, {
      ChangedSelection: ({ selectedKeys }) =>
        $.evolve({ selectedKeys: () => selectedKeys }),
      ClearedSelection: () => $.evolve({ selectedKeys: () => [] }),
    }),
  view: (h, model) =>
    VStack(h, { gap: 3, width: "100%" }).children(
      HStack(h, { gap: 3, vAlign: "center" }).children(
        Text(h, { type: "supporting" }).children(
          `${String(model.selectedKeys.length)} selected`,
        ),
        Button(h, {
          label: "Clear selection",
          variant: "ghost",
          size: "sm",
          props: { disabled: model.selectedKeys.length === 0 },
          onPress: TableSelectionMessage.ClearedSelection(),
        }),
      ),
      Table(h, {
        data: INVOICES,
        idKey: "id",
        hasHover: true,
        "aria-label": "Invoices",
        selectedKeys: model.selectedKeys,
        onSelectionChange: (selectedKeys) =>
          TableSelectionMessage.ChangedSelection({ selectedKeys }),
        getRowLabel: (invoice) => invoice.id,
        getIsItemSelectable: (invoice) => invoice.status !== "Void",
        getIsItemEnabled: (invoice) => invoice.status !== "Paid",
        columns: [
          { key: "id", header: "Invoice", width: pixel(112) },
          { key: "customer", header: "Customer", width: proportional(2) },
          { key: "status", header: "Status", width: pixel(88) },
          { key: "amount", header: "Amount", width: pixel(112), align: "end" },
        ],
      }),
    ),
});
