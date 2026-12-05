import { ProgressBar } from "#astryx-effect/ProgressBar.ts";
import { Table } from "#astryx-effect/Table.ts";
import { Text } from "#astryx-effect/Text.ts";
import { VStack } from "#astryx-effect/VStack.ts";
import type { Renderers } from "#parity/effect.ts";

import type { TableCaseRow } from "./cases.ts";

export const renderers: Renderers = {
  Table: (h, node, render) => {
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
