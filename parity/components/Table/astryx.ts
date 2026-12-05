import { VStack } from "@astryxdesign/core/Layout";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import {
  Table,
  type TableSortState,
  useTableSortable,
} from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

import type { TableCaseRow } from "./cases.ts";

/** A table whose `sort` plugin draws `sort` and changes nothing on a press. */
const SortedTable = ({
  sort,
  ...props
}: Readonly<Record<string, unknown>> & { readonly sort: TableSortState }) => {
  const plugin = useTableSortable({ sort, onSortChange: () => undefined });
  return createElement(loose(Table), { ...props, plugins: { sort: plugin } });
};

export const renderers: Renderers = {
  Table: (node, render) => {
    const { data, columns, sort, ...props } = node.props;
    const rows = data === undefined ? undefined : [...data];
    return createElement(loose(sort === undefined ? Table : SortedTable), {
      ...props,
      ...(sort === undefined ? {} : { sort: [...sort] }),
      data: rows,
      columns: columns?.map(({ cells, ...column }) => ({
        ...column,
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
