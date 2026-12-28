import { Button } from "astryx-effect/Button.ts";
import { svg } from "astryx-effect/glyph.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { pixel, proportional, Table } from "astryx-effect/Table.ts";
import { TableSelectionToolbar } from "astryx-effect/TableSelectionToolbar.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Component from "effect/ui/Component";
import * as Html from "effect/ui/html/Html";
import * as HtmlCommand from "effect/ui/html/HtmlCommand";
import * as UiSchema from "effect/ui/UiSchema";
import { Bell as BellSvg } from "lucide-static";

const Bell = svg(BellSvg);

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
  PressedSend: {},
});

const Summary = Html.ref("TableSelection.Summary", "span");

export const TableSelection = Html.component({
  name: "TableSelection",
  model: Schema.Struct({
    selectedKeys: Schema.Array(Schema.String),
    sent: Schema.Number,
  }),
  message: TableSelectionMessage,
}).make({
  init: () => ({ selectedKeys: ["INV-1041"], sent: 0 }),
  update: ($, message) =>
    TableSelectionMessage.match(message, {
      ChangedSelection: ({ selectedKeys }) =>
        $.evolve({ selectedKeys: () => selectedKeys }),
      ClearedSelection: () =>
        $.evolve({ selectedKeys: () => [] }).run(
          HtmlCommand.focus(Summary, () => Component.noop),
        ),
      PressedSend: () =>
        $.evolve({ sent: (sent) => sent + $.model.selectedKeys.length }),
    }),
  view: (h, model) =>
    VStack(h, { gap: 3, width: "100%" }).children(
      TableSelectionToolbar(h, {
        selectedKeys: model.selectedKeys,
        onClearSelection: TableSelectionMessage.ClearedSelection(),
        props: { items: [{ value: "send" }] },
        startContent: (toolbar) =>
          Button(h, {
            label: "Send reminder",
            variant: "ghost",
            size: "sm",
            icon: Icon(h, { icon: Bell }),
            element: toolbar.button({
              element: h.button.on(
                "click",
                TableSelectionMessage.PressedSend(),
              ),
              value: "send",
            }),
          }),
      }) ??
        Text(h, { type: "supporting" })
          .ref(Summary)
          .attr("tabindex", "-1")
          .children(
            `${String(model.sent)} ${model.sent === 1 ? "reminder" : "reminders"} sent`,
          ),
      Table(h, {
        data: INVOICES,
        idKey: "id",
        hasHover: true,
        "aria-label": "Invoices",
        selection: {
          selectedKeys: model.selectedKeys,
          onSelectionChange: (selectedKeys) =>
            TableSelectionMessage.ChangedSelection({ selectedKeys }),
          getRowLabel: (invoice) => invoice.id,
          getIsItemSelectable: (invoice) => invoice.status !== "Void",
          getIsItemEnabled: (invoice) => invoice.status !== "Paid",
        },
        columns: [
          { key: "id", header: "Invoice", width: pixel(112) },
          { key: "customer", header: "Customer", width: proportional(2) },
          { key: "status", header: "Status", width: pixel(88) },
          { key: "amount", header: "Amount", width: pixel(112), align: "end" },
        ],
      }),
    ),
});
