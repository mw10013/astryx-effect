// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * A table drawn by hand: Astryx's `Table` in children mode, with the look of
 * Astryx 0.7.35 `Table/Table.tsx` and its `TableHeader`, `TableBody`,
 * `TableFooter`, `TableRow`, `TableHeaderCell` and `TableCell`.
 *
 * `view` gets those six as parts, with the table's look already on them, where
 * Astryx reads it from a React context. Each part returns its builder, so
 * `colspan`, `scope` and the like chain on it.
 */

import type * as stylex from "@stylexjs/stylex";
import type * as Types from "effect/Types";
import type * as Html from "effect/ui/html/Html";
import type * as View from "effect/ui/View";

import {
  elementOf,
  type ElementOf,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { HeldTable } from "./tableBehavior.ts";
import {
  cellStyles,
  drawRow,
  headerCellStyles,
  lookOf,
  scrollRegion,
  tableElement,
  type TableLookProps,
} from "./tableLook.ts";

export interface ComposedTablePartOptions {
  /** StyleX styles merged after the part's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export interface ComposedTableRowOptions extends ComposedTablePartOptions {
  /** A header's row takes no stripe and no hover. */
  readonly isHeaderRow?: boolean | undefined;
}

export interface ComposedTableParts<M> {
  readonly header: (
    options?: ComposedTablePartOptions,
  ) => ElementOf<M, "thead">;
  readonly body: (options?: ComposedTablePartOptions) => ElementOf<M, "tbody">;
  readonly footer: (
    options?: ComposedTablePartOptions,
  ) => ElementOf<M, "tfoot">;
  readonly row: (options?: ComposedTableRowOptions) => ElementOf<M, "tr">;
  readonly headerCell: (
    options?: ComposedTablePartOptions,
  ) => ElementOf<M, "th">;
  readonly cell: (options?: ComposedTablePartOptions) => ElementOf<M, "td">;
}

export interface ComposedTableProps<M, R = never> extends TableLookProps {
  /** Draws the table's sections from its parts. */
  readonly view: (table: ComposedTableParts<M>) => View.Input<M, R>;
}

const composedTableParts = <M>(
  h: Html.H<M>,
  props: TableLookProps,
): ComposedTableParts<M> => {
  const look = lookOf(props);
  const { density } = look;
  const section = <T extends "thead" | "tbody" | "tfoot">(
    tag: T,
    name: string,
    options: ComposedTablePartOptions = {},
  ) => withStyleX(withThemeProps(elementOf(h, tag), name, {}), options.xstyle);
  return {
    header: (options) => section("thead", "table-header", options),
    body: (options) => section("tbody", "table-body", options),
    footer: (options) => section("tfoot", "table-footer", options),
    row: ({ isHeaderRow = false, xstyle } = {}) =>
      drawRow(h, look, { isBody: !isHeaderRow, xstyle }),
    headerCell: ({ xstyle } = {}) =>
      withStyleX(
        withThemeProps(elementOf(h, "th"), "table-header-cell", { density }),
        [headerCellStyles(look), xstyle],
      ),
    cell: ({ xstyle } = {}) =>
      withStyleX(
        withThemeProps(elementOf(h, "td"), "table-cell", { density }),
        [cellStyles(look), xstyle],
      ),
  };
};

export const ComposedTable = <M, R = never>(
  h: Html.H<M>,
  props: ComposedTableProps<M, R>,
): View.Child<M, Types.NoInfer<R>> =>
  HeldTable(h, {
    key: props.key,
    props: {
      rows: [],
      mode: "table",
      isWindowed: false,
      hasMore: false,
      isLoading: false,
      columnWindow: null,
      hasRowMenus: false,
    },
    onEmit: () => undefined,
    view: (held) =>
      held
        .viewport(
          scrollRegion(h, props, {
            fits: held.overflowsInline === false,
            isWindowed: false,
            pinsStart: false,
            pinsEnd: false,
          }),
        )
        .children(
          h.div
            .attr("data-scroll-content", "")
            .style({ overflow: "visible" })
            .children(
              held
                .table(tableElement(h, props, undefined))
                .children(props.view(composedTableParts(h, props))),
            ),
        ),
  });
