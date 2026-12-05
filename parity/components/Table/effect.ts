import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

import { ProgressBar } from "#astryx-effect/ProgressBar.ts";
import { Table } from "#astryx-effect/Table.ts";
import { Text } from "#astryx-effect/Text.ts";
import { VStack } from "#astryx-effect/VStack.ts";
import type { NodeOf } from "#parity/cases.ts";
import type { Renderers } from "#parity/effect.ts";

import type { TableCaseRow } from "./cases.ts";

const TableCaseMessage = UiSchema.TaggedEnum({ ChangedSort: {} });

/** A table whose sortable headings send a message that changes nothing. */
const SortedTable = Html.component({
  name: "SortedTable",
  props: Schema.Struct({ node: Schema.Unknown }),
  model: Schema.Struct({}),
  message: TableCaseMessage,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) => {
    const node = h.props.node as NodeOf<"Table">;
    return Table(h, {
      ...node.props,
      onSortChange: () => TableCaseMessage.ChangedSort(),
    });
  },
});

export const renderers: Renderers = {
  Table: (h, node, render) => {
    if (node.props.sort !== undefined) {
      return SortedTable(h, { props: { node } });
    }
    const { data, columns, ...props } = node.props;
    return Table(h, {
      ...props,
      data,
      columns: columns?.map(({ cells, ...column }) => ({
        ...column,
        renderCell:
          cells === undefined || data === undefined
            ? undefined
            : (item: TableCaseRow) => {
                const cell = cells[data.indexOf(item)];
                return cell === undefined ? null : render(cell);
              },
      })),
    });
  },
  TableViewsCell: (h, { props: { id, page, views, max } }) =>
    VStack(h, { gap: 1 }).children(
      ProgressBar(h, {
        key: id,
        label: `${page} views`,
        isLabelHidden: true,
        props: { value: views, max },
      }),
      Text(h, { type: "supporting" }).children(
        `${views.toLocaleString("en-US")} views`,
      ),
    ),
};
