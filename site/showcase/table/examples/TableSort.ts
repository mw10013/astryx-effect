import {
  pixel,
  proportional,
  sortTableData,
  Table,
  type TableSortComparator,
} from "astryx-effect/Table.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const ROLE_RANK = { Owner: 0, Admin: 1, Member: 2, Viewer: 3 } as const;

interface Member {
  readonly id: string;
  readonly name: string;
  readonly role: keyof typeof ROLE_RANK;
  readonly projects: number;
}

const MEMBERS: readonly Member[] = [
  { id: "ada", name: "Ada Lovelace", role: "Owner", projects: 12 },
  { id: "grace", name: "Grace Hopper", role: "Admin", projects: 9 },
  { id: "alan", name: "Alan Turing", role: "Member", projects: 4 },
  { id: "katherine", name: "Katherine Johnson", role: "Viewer", projects: 0 },
  { id: "edsger", name: "Edsger Dijkstra", role: "Member", projects: 21 },
];

// Roles sort by how much access they grant, not alphabetically.
const COMPARATORS: Readonly<Record<string, TableSortComparator<Member>>> = {
  role: (a, b) => ROLE_RANK[a.role] - ROLE_RANK[b.role],
};

const SortEntry = Schema.Struct({
  sortKey: Schema.String,
  direction: Schema.Literals(["ascending", "descending"]),
});

const TableSortMessage = UiSchema.TaggedEnum({
  ChangedSort: { sort: Schema.Array(SortEntry) },
});

export const TableSort = Html.component({
  name: "TableSort",
  model: Schema.Struct({ sort: Schema.Array(SortEntry) }),
  message: TableSortMessage,
}).make({
  init: () => ({ sort: [{ sortKey: "name", direction: "ascending" }] }),
  update: ($, message) =>
    TableSortMessage.match(message, {
      ChangedSort: ({ sort }) => $.evolve({ sort: () => sort }),
    }),
  view: (h, model) =>
    Table(h, {
      data: sortTableData(MEMBERS, model.sort, COMPARATORS),
      idKey: "id",
      hasHover: true,
      sortable: {
        sort: model.sort,
        isMultiSortEnabled: true,
        onSortChange: (sort) => TableSortMessage.ChangedSort({ sort }),
      },
      columns: [
        {
          key: "name",
          header: "Name",
          width: proportional(2),
          sortable: true,
        },
        { key: "role", header: "Role", width: pixel(112), sortable: true },
        {
          key: "projects",
          header: "Projects",
          width: pixel(112),
          align: "end",
          sortable: true,
        },
        { key: "id", header: "Handle", width: proportional(1) },
      ],
    }),
});
