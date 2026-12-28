import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

import { ComposedTable } from "#astryx-effect/ComposedTable.ts";
import { ProgressBar } from "#astryx-effect/ProgressBar.ts";
import { Table } from "#astryx-effect/Table.ts";
import { Text } from "#astryx-effect/Text.ts";
import { VStack } from "#astryx-effect/VStack.ts";
import type { NodeOf } from "#parity/cases.ts";
import type { Renderers } from "#parity/effect.ts";

import {
  type ComposedCaseRow,
  isControlled,
  type TableCaseRow,
  textOf,
} from "./cases.ts";

const TableCaseMessage = UiSchema.TaggedEnum({
  ChangedSort: {},
  ChangedFilter: {},
  ChangedSelection: {},
  Toggled: {},
});

const ControlledTable = Html.component({
  name: "ControlledTable",
  props: Schema.Struct({ node: Schema.Unknown }),
  model: Schema.Struct({}),
  message: TableCaseMessage,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) => {
    const {
      data = [],
      sort,
      isMultiSortEnabled,
      filters,
      filterVariant,
      selectedKeys,
      hasRowHighlight,
      disabledIds = [],
      unselectableIds = [],
      groups,
      tree,
      expansion,
      index,
      status,
      sticky,
      resizedWidths,
      pages,
      loadMore,
      ...props
    } = (h.props.node as NodeOf<"Table">).props;
    const onToggle = () => TableCaseMessage.Toggled();
    const plainIds = expansion?.plainIds ?? [];
    return Table(h, {
      ...props,
      data,
      idKey: (row) =>
        row.id === undefined ? data.indexOf(row) : textOf(row, "id"),
      groupedRows:
        groups === undefined
          ? undefined
          : {
              groupBy: (row) => textOf(row, groups.by),
              collapsedGroups: groups.collapsed ?? [],
              onCollapsedGroupsChange: onToggle,
              groupOrder: groups.order,
              renderGroupHeader:
                groups.hasCustomHeading === true
                  ? ({ key }) => Text(h, { type: "label" }).children(key)
                  : undefined,
            },
      tree:
        tree === undefined
          ? undefined
          : { ...tree, onExpandedKeysChange: onToggle },
      rowExpansion:
        expansion === undefined
          ? undefined
          : {
              expandedKeys: expansion.expandedKeys,
              onExpandedKeysChange: onToggle,
              renderExpanded: (row) =>
                Text(h, { type: "body" }).children(textOf(row, "detail")),
              getIsItemExpandable: (row) =>
                !plainIds.includes(textOf(row, "id")),
              panelVariant: expansion.panelVariant,
            },
      rowIndex: index,
      rowStatus:
        status === undefined
          ? undefined
          : { getStatus: (row) => status[textOf(row, "id")] },
      stickyColumns: sticky,
      columnResize:
        resizedWidths === undefined
          ? undefined
          : { columnWidths: resizedWidths, onColumnResizeEnd: onToggle },
      pagination:
        pages === undefined ? undefined : { ...pages, onPageChange: onToggle },
      infiniteScroll:
        loadMore === undefined
          ? undefined
          : { ...loadMore, hasMore: true, onLoadMore: onToggle() },
      sortable: {
        sort: sort ?? [],
        isMultiSortEnabled,
        onSortChange: () => TableCaseMessage.ChangedSort(),
      },
      filtering: {
        filters: filters ?? {},
        variant: filterVariant,
        onFilterChange: () => TableCaseMessage.ChangedFilter(),
      },
      selection:
        selectedKeys === undefined
          ? undefined
          : {
              selectedKeys,
              hasRowHighlight,
              onSelectionChange: () => TableCaseMessage.ChangedSelection(),
              getIsItemEnabled: (row) =>
                !disabledIds.includes(textOf(row, "id")),
              getIsItemSelectable: (row) =>
                !unselectableIds.includes(textOf(row, "id")),
            },
    });
  },
});

export const renderers: Renderers = {
  Table: (h, node, render) => {
    if (isControlled(node.props)) {
      return ControlledTable(h, { props: { node } });
    }
    const { data = [], columns, tree: _tree, ...props } = node.props;
    return Table(h, {
      ...props,
      data,
      idKey: (row) => data.indexOf(row),
      columns: columns?.map(({ cells, ...column }) => ({
        ...column,
        renderCell:
          cells === undefined
            ? undefined
            : (item: TableCaseRow) => {
                const cell = cells[data.indexOf(item)];
                return cell === undefined ? null : render(cell);
              },
      })),
    });
  },
  ComposedTable: (h, { props: { header, body, footer, ...props } }) =>
    ComposedTable(h, {
      ...props,
      view: (table) => {
        const rows = (
          sectionRows: readonly ComposedCaseRow[],
          isHeaderRow: boolean,
        ) =>
          sectionRows.map((cells) =>
            table
              .row({ isHeaderRow })
              .children(
                cells.map(({ text, colSpan }) =>
                  (isHeaderRow ? table.headerCell() : table.cell())
                    .attr(
                      "colspan",
                      colSpan === undefined ? undefined : String(colSpan),
                    )
                    .children(text),
                ),
              ),
          );
        return [
          table.header().children(rows(header, true)),
          table.body().children(rows(body, false)),
          footer !== undefined && table.footer().children(rows(footer, false)),
        ];
      },
    }),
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
