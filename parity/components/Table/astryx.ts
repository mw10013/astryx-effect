import { VStack } from "@astryxdesign/core/Layout";
import type {
  OperatorValue,
  PowerSearchConfig,
} from "@astryxdesign/core/PowerSearch";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import {
  Table,
  type TableFilterState,
  type TableSortState,
  useTableFiltering,
  useTableSelection,
  useTableSelectionState,
  useTableSortable,
} from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { createElement } from "react";

import type { TableColumnFilter } from "#astryx-effect/Table.ts";
import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

import type { TableCaseColumn, TableCaseRow } from "./cases.ts";

/** The port's column filter as the PowerSearch operator value it stands for. */
const operatorValueOf = (filter: TableColumnFilter): OperatorValue => {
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
    case "enum": {
      return { type: "enum", values: [...filter.values] };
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

/**
 * A table whose `sort`, `filter` and `selection` plugins draw `sort`,
 * `filters` and `selectedKeys` and change nothing on a press.
 */
const ControlledTable = ({
  sort,
  isMultiSortEnabled,
  filters,
  selectedKeys,
  hasRowHighlight,
  disabledIds,
  unselectableIds,
  caseColumns,
  ...props
}: Readonly<Record<string, unknown>> & {
  readonly data: TableCaseRow[];
  readonly sort: TableSortState | undefined;
  readonly isMultiSortEnabled: boolean | undefined;
  readonly filters: TableFilterState | undefined;
  readonly selectedKeys: readonly string[] | undefined;
  readonly hasRowHighlight: boolean | undefined;
  readonly disabledIds: readonly string[] | undefined;
  readonly unselectableIds: readonly string[] | undefined;
  readonly caseColumns: readonly TableCaseColumn[];
}) => {
  const { selectionConfig } = useTableSelectionState<TableCaseRow>({
    data: props.data,
    idKey: (row) => String(row.id),
    selectedKeys: new Set(selectedKeys),
    setSelectedKeys: NO_SELECTION_CHANGE,
    getIsItemEnabled: (row) => !(disabledIds ?? []).includes(String(row.id)),
    getIsItemSelectable: (row) =>
      !(unselectableIds ?? []).includes(String(row.id)),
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
  });
  return createElement(loose(Table), {
    ...props,
    plugins: {
      ...(sort === undefined ? {} : { sort: sortPlugin }),
      ...(filters === undefined ? {} : { filter: filterPlugin }),
      ...(selectedKeys === undefined ? {} : { selection: selectionPlugin }),
    },
    ...(selectedKeys === undefined ? {} : { idKey: "id" }),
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
      selectedKeys,
      hasRowHighlight,
      disabledIds,
      unselectableIds,
      ...props
    } = node.props;
    const rows = data === undefined ? undefined : [...data];
    const controlled =
      sort !== undefined || filters !== undefined || selectedKeys !== undefined;
    return createElement(loose(controlled ? ControlledTable : Table), {
      ...props,
      ...(controlled
        ? {
            sort: sort === undefined ? undefined : [...sort],
            isMultiSortEnabled,
            filters,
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
