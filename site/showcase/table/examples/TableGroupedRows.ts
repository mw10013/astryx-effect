import { pixel, proportional, Table } from "astryx-effect/Table.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const TICKETS = [
  {
    id: "T-912",
    subject: "Checkout fails for saved cards",
    priority: "Urgent",
    owner: "Priya Nair",
    age: "2 h",
  },
  {
    id: "T-907",
    subject: "Invoice PDF shows the wrong tax rate",
    priority: "High",
    owner: "Tomás Rivera",
    age: "1 d",
  },
  {
    id: "T-911",
    subject: "Password reset email never arrives",
    priority: "Urgent",
    owner: "Priya Nair",
    age: "5 h",
  },
  {
    id: "T-898",
    subject: "Add a CSV export to the usage report",
    priority: "Low",
    owner: "Unassigned",
    age: "6 d",
  },
  {
    id: "T-904",
    subject: "Webhook retries stop after one attempt",
    priority: "High",
    owner: "Mei Tanaka",
    age: "2 d",
  },
];

const TableGroupedRowsMessage = UiSchema.TaggedEnum({
  ChangedCollapsed: { collapsedGroups: Schema.Array(Schema.String) },
});

export const TableGroupedRows = Html.component({
  name: "TableGroupedRows",
  model: Schema.Struct({ collapsedGroups: Schema.Array(Schema.String) }),
  message: TableGroupedRowsMessage,
}).make({
  init: () => ({ collapsedGroups: ["Low"] }),
  update: ($, { collapsedGroups }) =>
    $.evolve({ collapsedGroups: () => collapsedGroups }),
  view: (h, model) =>
    Table(h, {
      data: TICKETS,
      idKey: "id",
      hasHover: true,
      "aria-label": "Support tickets by priority",
      groupedRows: {
        groupBy: (ticket) => ticket.priority,
        groupOrder: ["Urgent", "High", "Low"],
        collapsedGroups: model.collapsedGroups,
        onCollapsedGroupsChange: (collapsedGroups) =>
          TableGroupedRowsMessage.ChangedCollapsed({ collapsedGroups }),
      },
      columns: [
        { key: "subject", header: "Subject", width: proportional(3) },
        { key: "owner", header: "Owner", width: proportional(1) },
        { key: "age", header: "Age", width: pixel(64), align: "end" },
      ],
    }),
});
