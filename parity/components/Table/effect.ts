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

const TableCaseMessage = UiSchema.TaggedEnum({
  ChangedSort: {},
  ChangedFilter: {},
  ChangedSelection: {},
});

/**
 * A table whose sort, filter and selection controls send messages that
 * change nothing.
 */
const ControlledTable = Html.component({
  name: "ControlledTable",
  props: Schema.Struct({ node: Schema.Unknown }),
  model: Schema.Struct({}),
  message: TableCaseMessage,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) => {
    const { disabledIds, unselectableIds, ...props } = (
      h.props.node as NodeOf<"Table">
    ).props;
    return Table(h, {
      ...props,
      onSortChange: () => TableCaseMessage.ChangedSort(),
      onFilterChange: () => TableCaseMessage.ChangedFilter(),
      ...(props.selectedKeys === undefined
        ? {}
        : {
            idKey: "id",
            onSelectionChange: () => TableCaseMessage.ChangedSelection(),
            getIsItemEnabled: (row: TableCaseRow) =>
              !(disabledIds ?? []).includes(String(row.id)),
            getIsItemSelectable: (row: TableCaseRow) =>
              !(unselectableIds ?? []).includes(String(row.id)),
          }),
    });
  },
});

export const renderers: Renderers = {
  Table: (h, node, render) => {
    if (
      node.props.sort !== undefined ||
      node.props.filters !== undefined ||
      node.props.selectedKeys !== undefined
    ) {
      return ControlledTable(h, { props: { node } });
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
