import { VStack } from "@astryxdesign/core/Layout";
import type {
  OperatorValue,
  PowerSearchConfig,
} from "@astryxdesign/core/PowerSearch";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import {
  Table,
  TableBody,
  TableCell,
  type TableFilterState,
  TableFooter,
  TableHeader,
  TableHeaderCell,
  TableRow,
  type TableSortState,
  useTableColumnResize,
  useTableFiltering,
  useTableGroupedRows,
  useTableInfiniteScroll,
  useTablePagination,
  useTableRowExpansion,
  useTableRowIndex,
  useTableRowStatus,
  useTableSelection,
  useTableSelectionState,
  useTableSortable,
  useTableStickyColumns,
  useTableTreeData,
  useTableTreeState,
} from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { createElement } from "react";

import type { TableFilterVariant } from "#astryx-effect/Table.ts";
import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

import {
  type ComposedCaseRow,
  isControlled,
  type TableCaseColumn,
  type TableCaseFeatures,
  type TableCaseFilter,
  type TableCaseRow,
  textOf,
} from "./cases.ts";

/** The port's column filter as the PowerSearch operator value it stands for. */
const operatorValueOf = (filter: TableCaseFilter): OperatorValue => {
  switch (filter.type) {
    case "string": {
      return { type: "string" };
    }
    case "integer":
    case "float": {
      return {
        type: filter.type,
        ...(filter.minValue === undefined ? {} : { minValue: filter.minValue }),
        ...(filter.maxValue === undefined ? {} : { maxValue: filter.maxValue }),
      };
    }
    case "enum":
    case "enum_list": {
      return { type: filter.type, values: [...filter.values] };
    }
    case "date_absolute":
    case "time":
    case "string_list":
    case "entity_list": {
      return { type: filter.type };
    }
  }
};

/**
 * A PowerSearch field for each filtered column, its one operator the
 * column's filter, so `filter: key` resolves to it.
 */
const searchConfigOf = (
  columns: readonly TableCaseColumn[],
): PowerSearchConfig => ({
  name: "TableCase",
  fields: columns.flatMap(({ key, header, filter }) =>
    filter === undefined
      ? []
      : [
          {
            key,
            label: header ?? key,
            operators: [
              {
                key: "is",
                label: "is",
                value: operatorValueOf(filter),
              },
            ],
          },
        ],
  ),
});

const NO_SELECTION_CHANGE = () => undefined;

const idOf = (row: TableCaseRow) => textOf(row, "id");

const ControlledTable = ({
  sort,
  isMultiSortEnabled,
  filters,
  filterVariant,
  selectedKeys,
  hasRowHighlight,
  disabledIds,
  unselectableIds,
  caseColumns,
  groups,
  tree,
  expansion,
  index,
  status,
  sticky,
  resizedWidths,
  pages,
  loadMore,
  data,
  ...props
}: Readonly<Record<string, unknown>> &
  TableCaseFeatures & {
    readonly data: TableCaseRow[];
    readonly sort: TableSortState | undefined;
    readonly isMultiSortEnabled: boolean | undefined;
    readonly filters: TableFilterState | undefined;
    readonly filterVariant: TableFilterVariant | undefined;
    readonly selectedKeys: readonly string[] | undefined;
    readonly hasRowHighlight: boolean | undefined;
    readonly disabledIds: readonly string[] | undefined;
    readonly unselectableIds: readonly string[] | undefined;
    readonly caseColumns: readonly TableCaseColumn[];
  }) => {
  const { visibleData, treeConfig } = useTableTreeState<TableCaseRow>({
    data,
    idKey: idOf,
    expandedIds: new Set(tree?.expandedKeys),
    ...(tree?.indent === undefined ? {} : { indent: tree.indent }),
    ...(tree?.treeColumnKey === undefined
      ? {}
      : { treeColumnKey: tree.treeColumnKey }),
  });
  const treePlugin = useTableTreeData({
    ...treeConfig,
    hasExpandAllControl: tree?.hasExpandAllControl === true,
  });
  const rows = tree === undefined ? data : visibleData;
  const grouped = useTableGroupedRows<TableCaseRow>({
    data: rows,
    groupBy: (row) => textOf(row, groups?.by ?? "id"),
    collapsedGroups: new Set(groups?.collapsed),
    onToggleGroup: () => undefined,
    getRowKey: idOf,
    groupOrder: [...(groups?.order ?? [])],
    ...(groups?.hasCustomHeading === true
      ? {
          renderGroupHeader: (group) =>
            createElement(Text, { type: "label", children: group }),
        }
      : {}),
  });
  const ids = new Set(rows.map(idOf));
  const plainIds = expansion?.plainIds ?? [];
  const expansionPlugin = useTableRowExpansion<TableCaseRow>({
    expandedKeys: new Set(expansion?.expandedKeys),
    onToggle: () => undefined,
    getRowKey: idOf,
    renderExpanded: (row) =>
      createElement(Text, { type: "body", children: textOf(row, "detail") }),
    getIsItemExpandable: (row) =>
      ids.has(idOf(row)) && !plainIds.includes(idOf(row)),
    panelVariant: expansion?.panelVariant ?? "transparent",
  });
  const indexPlugin = useTableRowIndex<TableCaseRow>({
    data: rows,
    label: index?.label ?? "#",
    startFrom: index?.startFrom ?? 1,
  });
  const statusPlugin = useTableRowStatus<TableCaseRow>({
    getStatus: (row) => {
      const mark = status?.[idOf(row)];
      if (mark === undefined) return null;
      if ("status" in mark) return mark;
      const { icon, ...dot } = mark;
      return icon === undefined ? dot : { ...dot, icon };
    },
  });
  const stickyPlugin = useTableStickyColumns<TableCaseRow>({
    startKeys: [...(sticky?.startKeys ?? [])],
    endKeys: [...(sticky?.endKeys ?? [])],
  });
  const resizePlugin = useTableColumnResize<TableCaseRow>({
    columnWidths: { ...resizedWidths },
    onColumnResizeEnd: () => undefined,
  });
  const pagePlugin = useTablePagination<TableCaseRow>({
    ...(pages ?? { page: 1, pageSize: 1, totalItems: 1 }),
    onPageChange: () => undefined,
  });
  const loadPlugin = useTableInfiniteScroll<TableCaseRow>({
    hasMore: loadMore !== undefined,
    isLoading: loadMore?.isLoading === true,
    onLoadMore: () => Promise.resolve(),
  });
  const { selectionConfig } = useTableSelectionState<TableCaseRow>({
    data: rows,
    idKey: idOf,
    selectedKeys: new Set(selectedKeys),
    setSelectedKeys: NO_SELECTION_CHANGE,
    getIsItemEnabled: (row) => !(disabledIds ?? []).includes(idOf(row)),
    getIsItemSelectable: (row) => !(unselectableIds ?? []).includes(idOf(row)),
  });
  const selectionPlugin = useTableSelection({
    ...selectionConfig,
    hasRowHighlight: hasRowHighlight !== false,
  });
  const sortPlugin = useTableSortable({
    sort: sort ?? [],
    onSortChange: () => undefined,
    isMultiSortEnabled: isMultiSortEnabled === true,
  });
  const filterPlugin = useTableFiltering({
    filters: filters ?? {},
    onFilterChange: () => undefined,
    searchConfig: searchConfigOf(caseColumns),
    ...(filterVariant === undefined ? {} : { variant: filterVariant }),
  });
  return createElement(loose(Table), {
    ...props,
    data: groups === undefined ? rows : grouped.data,
    idKey: groups === undefined ? "id" : grouped.idKey,
    plugins: {
      ...(sort === undefined ? {} : { sort: sortPlugin }),
      ...(filters === undefined ? {} : { filter: filterPlugin }),
      ...(selectedKeys === undefined ? {} : { selection: selectionPlugin }),
      ...(tree === undefined ? {} : { tree: treePlugin }),
      ...(expansion === undefined ? {} : { expansion: expansionPlugin }),
      ...(index === undefined ? {} : { index: indexPlugin }),
      ...(status === undefined ? {} : { status: statusPlugin }),
      ...(groups === undefined ? {} : { groups: grouped.plugin }),
      ...(sticky === undefined ? {} : { sticky: stickyPlugin }),
      ...(resizedWidths === undefined ? {} : { resize: resizePlugin }),
      ...(pages === undefined ? {} : { pages: pagePlugin }),
      ...(loadMore === undefined ? {} : { loadMore: loadPlugin }),
    },
  });
};

export const renderers: Renderers = {
  Table: (node, render) => {
    const {
      data,
      columns,
      sort,
      isMultiSortEnabled,
      filters,
      filterVariant,
      selectedKeys,
      hasRowHighlight,
      disabledIds,
      unselectableIds,
      ...props
    } = node.props;
    const rows = data === undefined ? undefined : [...data];
    const controlled = isControlled(node.props);
    return createElement(loose(controlled ? ControlledTable : Table), {
      ...props,
      ...(controlled
        ? {
            sort: sort === undefined ? undefined : [...sort],
            isMultiSortEnabled,
            filters,
            filterVariant,
            selectedKeys,
            hasRowHighlight,
            disabledIds,
            unselectableIds,
            caseColumns: columns ?? [],
          }
        : {}),
      data: rows,
      columns: columns?.map(({ cells, filter, ...column }) => ({
        ...column,
        filter: filter === undefined ? undefined : column.key,
        renderCell:
          cells === undefined || rows === undefined
            ? undefined
            : (item: TableCaseRow) => {
                const cell = cells[rows.indexOf(item)];
                return cell === undefined ? null : render(cell);
              },
      })),
    });
  },
  ComposedTable: ({ props: { header, body, footer, ...props } }) => {
    const rows = (
      sectionRows: readonly ComposedCaseRow[],
      Cell: typeof TableCell | typeof TableHeaderCell,
    ) =>
      sectionRows.map((cells, index) =>
        createElement(
          loose(TableRow),
          { key: index, isHeaderRow: Cell === TableHeaderCell },
          cells.map(({ text, colSpan }) =>
            createElement(loose(Cell), { key: text, colSpan }, text),
          ),
        ),
      );
    return createElement(
      loose(Table),
      props,
      createElement(TableHeader, null, rows(header, TableHeaderCell)),
      createElement(TableBody, null, rows(body, TableCell)),
      footer === undefined
        ? null
        : createElement(TableFooter, null, rows(footer, TableCell)),
    );
  },
  TableViewsCell: ({ props: { page, views, max } }) =>
    createElement(
      VStack,
      { gap: 1 },
      createElement(ProgressBar, {
        value: views,
        max,
        label: `${page} views`,
        isLabelHidden: true,
      }),
      createElement(Text, {
        type: "supporting",
        children: `${views.toLocaleString("en-US")} views`,
      }),
    ),
};
