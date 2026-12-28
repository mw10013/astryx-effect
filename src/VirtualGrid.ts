/**
 * A table too big to draw whole: the kit's `VirtualGrid`, which draws only
 * the rows and columns near the visible part of a scrolling box. Astryx has
 * none, so it takes `Table`'s look, with a header row that stays at the top,
 * in `ScrollableArea`'s viewport.
 *
 * The behavior is the kit's, as `effect/ui/kit/VirtualGrid` documents it, and
 * so are `key`, `props` and `onEmit`; the columns' count and widths come from
 * `columns`. Row heights and column widths are exact, so a cell keeps to one
 * line and cuts longer text.
 *
 * The header covers the top of the viewport, so a `scrollTo` with
 * `align: "start"` puts its row under it; use `center`, or an `offset`.
 *
 * Left out of `Table`: sorting, filters, selection, stripes and hover.
 */

import {
  borderVars,
  colorVars,
  focusVars,
  spacingVars,
  typeScaleVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import type { SizeValue } from "@astryxdesign/core/utils";
import * as stylex from "@stylexjs/stylex";
import type * as Types from "effect/Types";
import type * as Html from "effect/ui/html/Html";
import * as KitVirtualGrid from "effect/ui/kit/VirtualGrid";
import type * as View from "effect/ui/View";

import { elementOf, withStyleX, withThemeProps } from "./internal.ts";
import { scrollableAreaAround } from "./ScrollableArea.ts";
import type { TableColumnAlign, TableDensity, TableDividers } from "./Table.ts";
import { tableRowMarker } from "./tableRowMarker.stylex.ts";
import {
  cellDensityStyles,
  dividerColumnStyles,
  dividerRowStyles,
  headerDensityStyles,
  headerStyles,
  overflowStyles,
  tableStyles,
} from "./tableStyles.ts";

const headerHeight = (padding: string) =>
  `calc(${typeScaleVars["--text-label-size"]} * ${typeScaleVars["--text-label-leading"]} + 2 * ${padding} + ${borderVars["--border-width"]})`;

/** Keeps a cell that takes focus from scrolling to under the header. */
const roomForHeaderStyles = stylex.create({
  compact: { scrollPaddingTop: headerHeight(spacingVars["--spacing-1"]) },
  balanced: { scrollPaddingTop: headerHeight(spacingVars["--spacing-2"]) },
  spacious: { scrollPaddingTop: headerHeight(spacingVars["--spacing-3"]) },
});

const styles = stylex.create({
  // The background is Astryx's for a pinned table column.
  headerRow: {
    display: "flex",
    position: "sticky",
    top: 0,
    zIndex: 1,
    backgroundColor: `var(--table-sticky-background, ${colorVars["--color-background-card"]})`,
  },
  viewport: {
    isolation: "isolate",
    outlineStyle: "none",
  },
  focusRingOverHeader: {
    "--_virtual-grid-ring": {
      default: "none",
      ":has(> :focus-visible)": focusVars["--focus-outline-style"],
    },
    "::after": {
      content: '""',
      position: "absolute",
      inset: 0,
      pointerEvents: "none",
      outlineWidth: focusVars["--focus-outline-width"],
      outlineStyle: "var(--_virtual-grid-ring)",
      outlineColor: focusVars["--focus-outline-color"],
      outlineOffset: `calc(-1 * ${focusVars["--focus-outline-width"]})`,
    },
  },
  // `Table`'s cut cell takes `maxWidth: 0`, which only a `<td>` ignores.
  cell: {
    maxWidth: "none",
    alignContent: "center",
  },
});

/** One column: its heading, width, alignment and cell content. */
export interface VirtualGridColumn<M, R = never> {
  /** Tells the column apart from the others. */
  readonly key: string;
  readonly header: View.Input<M, R>;
  /** In pixels; `props.columns.size` by default. */
  readonly width?: number | undefined;
  /** The heading's and cells' text alignment; `start` by default. */
  readonly align?: TableColumnAlign | undefined;
  /** The cell's content in the row at an index, from 0. */
  readonly renderCell: (row: number) => View.Input<M, R>;
}

/** The kit's props, but the columns' count and widths, which `columns` gives. */
export interface VirtualGridKitProps {
  /** The header is row 1, so `firstPosition` is 2 by default. */
  readonly rows: KitVirtualGrid.VirtualGridAxis;
  readonly columns: Omit<KitVirtualGrid.VirtualGridAxis, "count" | "sizes">;
}

export interface VirtualGridProps<M> extends Pick<
  View.Child.Options<VirtualGridKitProps, KitVirtualGrid.VirtualGridEvents, M>,
  "key" | "props" | "onEmit"
> {
  /** Names the table and its scrolling box. */
  readonly label: string;
  /** The scrolling box's height. A number is pixels; a string is used as is. */
  readonly height: SizeValue;
  /**
   * The cells' padding; `balanced` by default. `Table`'s rows of one line of
   * text are 29, 37 and 45 pixels tall, from `compact` to `spacious`.
   */
  readonly density?: TableDensity | undefined;
  /** Lines between rows, columns, both or none; `rows` by default. */
  readonly dividers?: TableDividers | undefined;
  /** StyleX styles merged after the scrolling box's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

/** The kit's `VirtualGrid` with `Table`'s look. */
export const VirtualGrid = <M, R = never>(
  h: Html.H<M>,
  props: VirtualGridProps<M>,
  columns: readonly VirtualGridColumn<M, R>[],
): View.Child<M, Types.NoInfer<R>> => {
  const { rows, columns: columnAxis } = props.props;
  const density = props.density ?? "balanced";
  const dividers = props.dividers ?? "rows";
  const rowDividers = dividers === "rows" || dividers === "grid";
  const columnDividers = dividers === "columns" || dividers === "grid";
  return KitVirtualGrid.VirtualGrid(h, {
    key: props.key,
    props: {
      rows: { ...rows, firstPosition: rows.firstPosition ?? 2 },
      columns: {
        ...columnAxis,
        count: columns.length,
        sizes: columns.map(({ width }) => width ?? columnAxis.size),
      },
    },
    onEmit: props.onEmit,
    view: (grid) => {
      const drawn = grid.columns.flatMap((index) => {
        const column = columns[index];
        return column === undefined ? [] : [{ column, index }];
      });
      const row = () => withThemeProps(elementOf(h, "div"), "table-row", {});
      const headerCells = drawn.map(({ column, index }) =>
        grid.cell({
          element: withStyleX(
            withThemeProps(elementOf(h, "div"), "table-header-cell", {
              density,
            }),
            [
              headerStyles.cell,
              headerDensityStyles[density],
              headerStyles.divider,
              overflowStyles.cell,
              columnDividers && dividerColumnStyles.cell,
              styles.cell,
            ],
            { textAlign: column.align },
          )
            .key(column.key)
            .attr("role", "columnheader")
            .children(column.header),
          index,
        }),
      );
      const bodyCells = (rowIndex: number) =>
        drawn.map(({ column, index }) =>
          grid.cell({
            element: withStyleX(
              withThemeProps(elementOf(h, "div"), "table-cell", { density }),
              [
                cellDensityStyles[density],
                overflowStyles.cell,
                rowDividers && dividerRowStyles.cell,
                columnDividers && dividerColumnStyles.cell,
                styles.cell,
              ],
              { textAlign: column.align },
            )
              .key(column.key)
              .children(column.renderCell(rowIndex)),
            index,
          }),
        );
      return scrollableAreaAround(
        h,
        {
          axis: "both",
          label: props.label,
          height: props.height,
          xstyle: [
            styles.focusRingOverHeader,
            props.xstyle,
          ] as unknown as stylex.StyleXStyles,
        },
        {
          part: grid.viewport,
          xstyle: [styles.viewport, roomForHeaderStyles[density]],
        },
        grid
          .grid(
            withStyleX(withThemeProps(elementOf(h, "div"), "table", {}), [
              tableStyles.base,
            ]),
          )
          .attr("aria-label", props.label)
          .children(
            withStyleX(row(), styles.headerRow)
              .attr("role", "row")
              .attr("aria-rowindex", "1")
              .children(headerCells),
            grid.body(elementOf(h, "div")).children(
              grid.rows.map((index) =>
                grid
                  .row({
                    element: withStyleX(row(), tableRowMarker).key(
                      String(index),
                    ),
                    index,
                  })
                  .attr(
                    "data-table-final-row",
                    String(index === (rows.count ?? 0) - 1),
                  )
                  .children(bodyCells(index)),
              ),
            ),
          ),
      );
    },
  });
};
