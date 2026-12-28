import { proportional, sortTableData, Table } from "astryx-effect/Table.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const DOCUMENTS = [
  { id: "plan", name: "Launch plan", owner: "Priya" },
  { id: "budget", name: "Budget 2027", owner: "Marcus" },
  { id: "notes", name: "Interview notes", owner: "Lena" },
  { id: "brief", name: "Design brief", owner: "Priya" },
];

const TableRowActionsMessage = UiSchema.TaggedEnum({
  Sorted: {
    sort: Schema.Array(
      Schema.Struct({
        sortKey: Schema.String,
        direction: Schema.Literals(["ascending", "descending"]),
      }),
    ),
  },
  Starred: { id: Schema.String },
  Deleted: { id: Schema.String },
});

export const TableRowActions = Html.component({
  name: "TableRowActions",
  model: Schema.Struct({
    sort: TableRowActionsMessage.cases.Sorted.fields.sort,
    starred: Schema.Array(Schema.String),
    deleted: Schema.Array(Schema.String),
  }),
  message: TableRowActionsMessage,
}).make({
  init: () => ({ sort: [], starred: ["plan"], deleted: [] }),
  update: {
    Sorted: ($, { sort }) => $.evolve({ sort: () => sort }),
    Starred: ($, { id }) =>
      $.evolve({
        starred: (starred) =>
          starred.includes(id)
            ? starred.filter((other) => other !== id)
            : [...starred, id],
      }),
    Deleted: ($, { id }) =>
      $.evolve({ deleted: (deleted) => [...deleted, id] }),
  },
  view: (h, { sort, starred, deleted }) =>
    Table(h, {
      data: sortTableData(
        DOCUMENTS.filter(({ id }) => !deleted.includes(id)),
        sort,
      ),
      idKey: "id",
      "aria-label": "Documents",
      hasHover: true,
      accessibility: "grid",
      sortable: {
        sort,
        onSortChange: (next) => TableRowActionsMessage.Sorted({ sort: next }),
      },
      getContextMenuActions: ({ id }) => [
        {
          id: "star",
          label: "Starred",
          isChecked: starred.includes(id),
          onSelect: TableRowActionsMessage.Starred({ id }),
        },
        {
          id: "delete",
          label: "Delete",
          group: "danger",
          variant: "destructive",
          onSelect: TableRowActionsMessage.Deleted({ id }),
        },
      ],
      columns: [
        {
          key: "name",
          header: "Document",
          width: proportional(2),
          sortable: true,
          renderCell: ({ id, name }) =>
            starred.includes(id) ? `${name} ★` : name,
        },
        {
          key: "owner",
          header: "Owner",
          width: proportional(1),
          sortable: true,
        },
      ],
    }),
});
