// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Table`, with the look of Astryx 0.7.35 `Table/Table.tsx`,
 * `Table/BaseTable.tsx` and its cells and rows. Column widths are Astryx's
 * own, from `@astryxdesign/core/Table/utils`.
 *
 * Each Astryx plugin is a prop that holds its config, and passing it turns the
 * feature on. The caller's Model holds the sort, filters, selection and what is
 * open; each callback turns the next value into the caller's message.
 * `ComposedTable` draws a table by hand.
 *
 * `data` is drawn in the order given. Derive it with `filterTableData` or
 * `filterTableTree`, then `sortTableData` or `sortTableTree`; the table then
 * groups it, flattens its trees and adds the open panels.
 *
 * Differences from Astryx: select-all covers every item of `data`, inside
 * closed groups and branches too; `virtualization` measures rows, so it works
 * with every other feature; with `accessibility: "grid"`, a table with groups
 * or a tree is a `treegrid`.
 */

import {
  capitalize,
  type ColumnWidth,
  generateColumns,
  pixel,
} from "@astryxdesign/core/Table/utils";
import type * as stylex from "@stylexjs/stylex";
import type * as Types from "effect/Types";
import type * as Html from "effect/ui/html/Html";
import * as KitCollapsible from "effect/ui/kit/Collapsible";
import * as KitVirtualList from "effect/ui/kit/VirtualList";
import type * as Renderer from "effect/ui/Renderer";
import type * as View from "effect/ui/View";

import { CheckboxInput } from "./CheckboxInput.ts";
import { EmptyState } from "./EmptyState.ts";
import {
  elementOf,
  type ElementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { HeldTable, ROW_MENU, type TableMode } from "./tableBehavior.ts";
import {
  columnSpans,
  defaultCell,
  fieldOf,
  layOutColumns,
  minimumWidth,
  mountedColumns,
  type TableColumn,
  type TableColumnGap,
  type TableColumnSettings,
  type TableColumnSpan,
  type TableStickyColumns,
} from "./tableColumns.ts";
import { CUT_TEXT, CutTextTip } from "./tableCutText.ts";
import {
  expandAllHeading,
  groupHeading,
  panelToggle,
  panelToggleHeading,
  type TableGroupedRows,
  type TableRowExpansion,
  type TableTree,
  toggleKey,
  treeCell,
} from "./tableDisclosure.ts";
import { FilterPopover, type TableFiltering } from "./tableFilter.ts";
import {
  cellStyles,
  drawRow,
  headerCellStyles,
  lookOf,
  scrollRegion,
  tableElement,
  type TableLookProps,
} from "./tableLook.ts";
import {
  rowNumber,
  rowStatusMark,
  type TableRowIndex,
  type TableRowStatus,
} from "./tableMarks.ts";
import { type TableContextAction, TableContextMenu } from "./tableMenu.ts";
import {
  loadMoreSurface,
  pageControls,
  pagedStyles,
  rowsBeforePage,
  type TableInfiniteScroll,
  type TablePagination,
} from "./tablePaging.ts";
import {
  ColumnResizer,
  resizeHeaderStyles,
  type TableColumnResize,
  TrackEdges,
} from "./tableResize.ts";
import { gridRowMarker } from "./tableRowMarker.stylex.ts";
import {
  panelRowOf,
  type TableItemRow,
  tableItems,
  type TableRow,
  tableRows,
} from "./tableRows.ts";
import {
  sortActions,
  SortCell,
  sortHeading,
  sortKeyOf,
  type TableSortable,
} from "./tableSort.ts";
import {
  chevronCellStyles,
  chevronHeaderCellStyles,
  cutHeadingStyles,
  EXPANSION_COLUMN_WIDTH,
  expansionStyles,
  filterStyles,
  gridStyles,
  groupStyles,
  headerEndStyles,
  labelRowStyles,
  menuTriggerStyles,
  panelDividerStyles,
  panelIndentStyles,
  panelMotionStyles,
  selectionStyles,
  sortStyles,
  stickyStyles,
} from "./tableStyles.ts";
import { Text } from "./Text.ts";
import { cutTextDirection, truncatedTextStyles } from "./textDirection.ts";
import { VisuallyHidden } from "./VisuallyHidden.ts";

export { pixel, proportional } from "@astryxdesign/core/Table/utils";
export type {
  ColumnWidth,
  PixelWidth,
  ProportionalWidth,
} from "@astryxdesign/core/Table/utils";
export type {
  TableColumn,
  TableColumnAlign,
  TableColumnSettings,
  TableStickyColumns,
} from "./tableColumns.ts";
export {
  type TableGroup,
  type TableGroupedRows,
  type TableRowExpansion,
  type TableTree,
  type TableTreeIndent,
  toggleKey,
} from "./tableDisclosure.ts";
export {
  filterTableData,
  filterTableTree,
  setTableFilter,
  TableColumnFilter,
  type TableFiltering,
  TableFilterOption,
  type TableFilterState,
  TableFilterValue,
} from "./tableFilter.ts";
export type {
  TableDensity,
  TableDividers,
  TableLookProps,
  TableTextOverflow,
  TableVerticalAlign,
} from "./tableLook.ts";
export type { TableContextAction } from "./tableMenu.ts";
export {
  paginateTableData,
  type TableInfiniteScroll,
  type TablePagination,
} from "./tablePaging.ts";
export type { TableColumnResize } from "./tableResize.ts";
export type {
  TableRowIndex,
  TableRowStatus,
  TableRowStatusColor,
  TableRowStatusMark,
} from "./tableMarks.ts";
export {
  sortTableData,
  sortTableTree,
  type TableSortable,
  type TableSortableColumnConfig,
  type TableSortComparator,
  type TableSortDirection,
  type TableSortEntry,
  type TableSortState,
} from "./tableSort.ts";

/** Rows the user can pick, Astryx's `useTableSelection` and its state hook. */
export interface TableSelection<T, M> {
  /** The picked rows' keys. Keys outside `data` stay picked. */
  readonly selectedKeys: readonly string[];
  /** The message a checkbox's press sends, from the next picked keys. */
  readonly onSelectionChange: (selectedKeys: readonly string[]) => M;
  /** `false` leaves a row without a checkbox and out of select-all. */
  readonly getIsItemSelectable?: ((item: T) => boolean) | undefined;
  /**
   * `false` disables a row's checkbox; select-all keeps its state as it is.
   */
  readonly getIsItemEnabled?: ((item: T) => boolean) | undefined;
  /** Names a row's checkbox "Select <label>"; "Select row" without it. */
  readonly getRowLabel?: ((item: T) => string) | undefined;
  /** A picked row's accent wash; `true` by default. */
  readonly hasRowHighlight?: boolean | undefined;
  /** The checkbox column's width in pixels; 36 by default. */
  readonly width?: number | undefined;
}

/**
 * Rows that do something when pressed. Astryx has none. The table takes grid
 * keys with it, so Enter presses the row that has the focus. A press on a
 * control in the row, or one that selects text, is not a press on the row.
 */
export interface TableRowPress<T, M> {
  readonly onRowPress: (item: T) => M;
  /** The key of the row that shows now, such as the one a side panel details. */
  readonly currentKey?: string | null | undefined;
  readonly getIsItemPressable?: ((item: T) => boolean) | undefined;
}

/** Draws only what is near the visible part, in a box that scrolls. */
export interface TableVirtualization {
  readonly rows?:
    | {
        /** A first guess at a row's height in pixels; rows are measured. */
        readonly rowHeight: number;
        /** The box's height before it is measured, and on the server. */
        readonly initialViewportHeight?: number | undefined;
      }
    | undefined;
  /**
   * Draws only the columns near the visible ones too. Pinned columns and the
   * one that holds the focus always stay.
   */
  readonly columns?:
    | {
        /** The box's width before it is measured, and on the server. */
        readonly initialViewportWidth: number;
      }
    | undefined;
}

/** What `getRowXstyle` can style a row by. */
export interface TableRowState {
  readonly isSelected: boolean;
  readonly isCurrent: boolean;
  /** Whether its detail panel or tree branch is open. */
  readonly isExpanded: boolean;
}

export interface TableProps<
  M,
  T extends object,
  R = never,
> extends TableLookProps {
  /** The rows, one per item; a tree's root rows. */
  readonly data: readonly T[];
  /** The columns; without them, one per key of the first item. */
  readonly columns?: readonly TableColumn<T, M, R>[] | undefined;
  /** A row's own key: the field that holds it, or a function of the item. */
  readonly idKey: (keyof T & string) | ((item: T) => string | number);
  /** Shown when `data` is empty; `false` shows nothing. "No data" by default. */
  readonly emptyState?: View.Input<M, R> | false | undefined;
  /** The first body row's `aria-rowindex`; setting it numbers the rows. */
  readonly rowIndexStart?: number | undefined;
  /** The `aria-rowcount` of the whole data set; setting it numbers the rows. */
  readonly rowCount?: number | undefined;
  /** StyleX styles for one body row, merged after its own. */
  readonly getRowXstyle?:
    | ((item: T, state: TableRowState) => stylex.StyleXStyles | undefined)
    | undefined;
  /**
   * A body row's own ref, such as `Row.at(item.id)`, for an `HtmlCommand` that
   * focuses or scrolls to it. Focus needs a grid, whose rows take it.
   */
  readonly getRowRef?:
    | ((item: T) => Renderer.Ref<HTMLTableRowElement>)
    | undefined;
  readonly sortable?: TableSortable<M> | undefined;
  readonly filtering?: TableFiltering<M> | undefined;
  readonly selection?: TableSelection<T, M> | undefined;
  readonly groupedRows?: TableGroupedRows<T, M, R> | undefined;
  readonly tree?: TableTree<T, M> | undefined;
  readonly rowExpansion?: TableRowExpansion<T, M, R> | undefined;
  readonly rowIndex?: TableRowIndex<M, R> | undefined;
  readonly rowStatus?: TableRowStatus<T> | undefined;
  readonly rowPress?: TableRowPress<T, M> | undefined;
  readonly stickyColumns?: TableStickyColumns | undefined;
  readonly columnResize?: TableColumnResize<M> | undefined;
  readonly columnSettings?: TableColumnSettings | undefined;
  readonly pagination?: TablePagination<M> | undefined;
  readonly infiniteScroll?: TableInfiniteScroll<M> | undefined;
  readonly virtualization?: TableVirtualization | undefined;
  /**
   * The actions of a row's context menu, before "Expand row". An empty list
   * leaves the browser's own menu.
   */
  readonly getContextMenuActions?:
    | ((item: T) => readonly TableContextAction<M>[])
    | undefined;
  /**
   * One tab stop for the rows, with the arrows, Home, End, Page Up and Page
   * Down to move between them, and Left and Right into a row's controls.
   */
  readonly accessibility?: "grid" | undefined;
}

export const TableOmittedProps = {
  plugins: {
    rule: "kit-owns-it",
    reason: "Each plugin is a prop of its own, named after it.",
  },
  children: {
    rule: "kit-owns-it",
    reason: "Children mode is `ComposedTable`.",
  },
  scrollWrapper: {
    rule: "react-runtime",
    reason:
      "A React component in place of the scroll container, for plugin chrome around it.",
  },
} satisfies OmittedProps;

type Feature = "status" | "index" | "expansion" | "selection";

interface DrawnColumn<T, M, R> {
  readonly key: string;
  readonly width?: ColumnWidth | undefined;
  readonly align?: TableColumn<T, M, R>["align"];
  readonly feature?: Feature;
  readonly source: TableColumn<T, M, R>;
  readonly cell: (row: TableItemRow<T>) => View.Input<M, R>;
}

/**
 * A table of `data` with Astryx's look. Its requirement is the services its
 * headers, cells and `emptyState` need; TypeScript infers one service from
 * them, so views that need different ones name them all as `R`.
 */
export const Table = <M, T extends object, R = never>(
  h: Html.H<M>,
  props: TableProps<M, T, R>,
): View.Child<M, Types.NoInfer<R>> => {
  const {
    data,
    idKey,
    sortable,
    filtering,
    selection,
    groupedRows,
    tree,
    rowExpansion,
    rowIndex,
    rowStatus,
    rowPress,
    stickyColumns,
    columnResize,
    pagination,
    infiniteScroll,
  } = props;
  const windowing = props.virtualization?.rows;
  const columnWindowing = props.virtualization?.columns;
  const look = lookOf(props);
  const { density, truncates } = look;
  const keyed = (name: string) =>
    props.key === undefined ? name : `${props.key}-${name}`;
  const keyOf = (item: T) =>
    String(typeof idKey === "function" ? idKey(item) : item[idKey]);
  const childrenKey = tree?.childrenKey ?? "children";
  const getChildren = (item: T) => {
    const children = fieldOf(item, childrenKey);
    return Array.isArray(children) ? (children as readonly T[]) : undefined;
  };

  const rows = tableRows<T>({
    data,
    keyOf,
    groups: groupedRows,
    tree: tree === undefined ? undefined : { ...tree, getChildren },
    panels: rowExpansion,
  });
  const byKey = new Map(rows.map((row) => [row.key, row]));
  const mode: TableMode =
    props.accessibility !== "grid" && rowPress === undefined
      ? "table"
      : groupedRows === undefined && tree === undefined
        ? "grid"
        : "treegrid";

  const selectedKeys = new Set(selection?.selectedKeys);
  const isSelectable = (item: T) =>
    selection !== undefined && selection.getIsItemSelectable?.(item) !== false;
  const isEnabled = (item: T) => selection?.getIsItemEnabled?.(item) !== false;
  const items =
    selection === undefined && tree?.hasExpandAllControl !== true
      ? []
      : tableItems(data, tree === undefined ? undefined : getChildren);

  const toggleGroup = (grouping: TableGroupedRows<T, M, R>, group: string): M =>
    grouping.onCollapsedGroupsChange(
      toggleKey(grouping.collapsedGroups, group),
    );
  const toggleBranch = (branches: TableTree<T, M>, key: string): M =>
    branches.onExpandedKeysChange(toggleKey(branches.expandedKeys, key));
  const togglePanel = (panels: TableRowExpansion<T, M, R>, key: string): M =>
    panels.onExpandedKeysChange(toggleKey(panels.expandedKeys, key));

  const selectionColumn = (
    picking: TableSelection<T, M>,
  ): DrawnColumn<T, M, R> => {
    const actionable = items
      .filter((item) => isSelectable(item) && isEnabled(item))
      .map(keyOf);
    const picked = actionable.filter((key) => selectedKeys.has(key)).length;
    const isAllSelected = actionable.length > 0 && picked === actionable.length;
    const header = withStyleX(
      elementOf(h, "div"),
      selectionStyles.center,
    ).children(
      CheckboxInput(h, {
        key: keyed("select-all"),
        label: "Select all rows",
        isLabelHidden: true,
        size: "sm",
        props: {
          checked: isAllSelected,
          indeterminate: picked > 0 && !isAllSelected,
        },
        onEmit: {
          Toggled: () => {
            const acted = new Set(actionable);
            const kept = picking.selectedKeys.filter((key) => !acted.has(key));
            return picking.onSelectionChange(
              isAllSelected ? kept : [...kept, ...actionable],
            );
          },
        },
      }),
    );
    return {
      key: "__selection",
      feature: "selection",
      width: pixel(picking.width ?? 36),
      source: { key: "__selection", header },
      cell: ({ item }) => {
        if (!isSelectable(item)) return null;
        const key = keyOf(item);
        const label = picking.getRowLabel?.(item);
        return withStyleX(elementOf(h, "div"), selectionStyles.center).children(
          CheckboxInput(h, {
            key: keyed(`select-${key}`),
            label: label === undefined ? "Select row" : `Select ${label}`,
            isLabelHidden: true,
            size: "sm",
            props: {
              checked: selectedKeys.has(key),
              disabled: !isEnabled(item),
            },
            onEmit: {
              Toggled: () =>
                picking.onSelectionChange(toggleKey(picking.selectedKeys, key)),
            },
          }),
        );
      },
    };
  };

  const statusColumn = (status: TableRowStatus<T>): DrawnColumn<T, M, R> => ({
    key: "__rowStatus",
    feature: "status",
    width: pixel(status.width ?? 28),
    source: {
      key: "__rowStatus",
      header: VisuallyHidden(h).children("Row status"),
    },
    cell: ({ item }) => {
      const mark = status.getStatus(item);
      return mark === null || mark === undefined
        ? null
        : rowStatusMark(h, mark);
    },
  });

  const indexColumn = (index: TableRowIndex<M, R>): DrawnColumn<T, M, R> => ({
    key: "__rowIndex",
    feature: "index",
    width: pixel(index.width ?? 48),
    align: "end",
    source: { key: "__rowIndex", header: index.label ?? "#" },
    cell: (row) => rowNumber(h, row.index + (index.startFrom ?? pageStart + 1)),
  });

  const pageStart = pagination === undefined ? 0 : rowsBeforePage(pagination);
  const panelId = (key: string) => h.id("table-panel", keyed(key));
  const expansionColumn = (
    panels: TableRowExpansion<T, M, R>,
  ): DrawnColumn<T, M, R> => ({
    key: "__expansion",
    feature: "expansion",
    width: pixel(panels.width ?? EXPANSION_COLUMN_WIDTH),
    source: { key: "__expansion", header: panelToggleHeading(h) },
    cell: ({ item, isPanelOpen }) => {
      if (isPanelOpen === undefined) return null;
      const key = keyOf(item);
      return panelToggle(h, {
        isOpen: isPanelOpen,
        rowLabel: panels.getRowLabel?.(item),
        isBesideTree: tree !== undefined,
        panelId: panelId(key),
        onToggle: togglePanel(panels, key),
      });
    },
  });

  const everyColumn: readonly TableColumn<T, M, R>[] =
    props.columns ??
    generateColumns([...data] as Record<string, unknown>[]).map(
      ({ key, width }) => ({ key, header: capitalize(key), width }),
    );
  const given =
    props.columnSettings?.activeColumnKeys.flatMap((key) =>
      everyColumn.filter((column) => column.key === key),
    ) ?? everyColumn;
  const treeColumnKey =
    given.find(({ key }) => key === tree?.treeColumnKey)?.key ?? given[0]?.key;

  const dataCell = (
    column: TableColumn<T, M, R>,
    item: T,
  ): View.Input<M, R> => {
    if (column.renderCell !== undefined) return column.renderCell(item);
    const text = defaultCell(fieldOf(item, column.key));
    return truncates && text !== ""
      ? Text(h, { type: "body", maxLines: 1 }).attr(CUT_TEXT, "").children(text)
      : text;
  };
  const columns: readonly DrawnColumn<T, M, R>[] = [
    ...(rowStatus === undefined ? [] : [statusColumn(rowStatus)]),
    ...(rowIndex === undefined ? [] : [indexColumn(rowIndex)]),
    ...(rowExpansion === undefined ? [] : [expansionColumn(rowExpansion)]),
    ...(selection === undefined ? [] : [selectionColumn(selection)]),
    ...given.map((column): DrawnColumn<T, M, R> => ({
      key: column.key,
      width: column.width,
      align: column.align,
      source: column,
      cell: (row) => {
        const content = dataCell(column, row.item);
        return tree === undefined || column.key !== treeColumnKey
          ? content
          : treeCell(
              h,
              {
                depth: row.level - (groupedRows === undefined ? 1 : 2),
                indent: tree.indent,
                isExpanded: row.isExpanded,
                isCompact: density === "compact",
                rowLabel: tree.getRowLabel?.(row.item),
                onToggle: toggleBranch(tree, keyOf(row.item)),
              },
              content,
            );
      },
    })),
  ];
  const layout = layOutColumns(columns, {
    sticky: stickyColumns,
    resized: columnResize?.columnWidths,
    isWindowed: columnWindowing !== undefined,
  });
  const resizable = columns.flatMap(({ key, width, feature, source }) => {
    const place = layout.places.get(key);
    return columnResize === undefined ||
      feature !== undefined ||
      source.resizable === false ||
      place === undefined
      ? []
      : [
          {
            key,
            place: place.index,
            floor: place.floor,
            minimum: columnResize.minWidth ?? minimumWidth(width),
          },
        ];
  });
  const pins = [...layout.places.values()].flatMap(({ pin }) =>
    pin === undefined ? [] : [pin],
  );

  const pinStyles = (key: string, part: "headerCell" | "bodyCell") => {
    const pin = layout.places.get(key)?.pin;
    return {
      xstyle: pin !== undefined && [
        stickyStyles.cell,
        stickyStyles[part],
        pin.isEdge &&
          (pin.side === "start"
            ? stickyStyles.startEdge
            : stickyStyles.endEdge),
      ],
      style:
        pin === undefined
          ? {}
          : pin.side === "start"
            ? { insetInlineStart: `var(--_table-pin-inset, ${pin.offset})` }
            : { insetInlineEnd: `var(--_table-pin-inset, ${pin.offset})` },
    };
  };

  const sort = sortable?.sort ?? [];
  const labelRow = (
    heading: View.Input<M, R>,
    end: View.Input<M, R>,
    direction?: ReturnType<typeof cutTextDirection>,
  ) =>
    withStyleX(elementOf(h, "div"), labelRowStyles.row).children(
      withStyleX(elementOf(h, "span"), [
        labelRowStyles.label,
        direction !== undefined && truncatedTextStyles.pageAlign,
      ])
        .attr("dir", direction)
        .children(heading),
      end,
    );

  const expandAll = (branches: TableTree<T, M>, heading: View.Input<M, R>) => {
    const expandable = items
      .filter(
        (item) =>
          (getChildren(item)?.length ?? 0) > 0 ||
          branches.getIsItemExpandable?.(item) === true,
      )
      .map(keyOf);
    const open = new Set(branches.expandedKeys);
    const isAllExpanded =
      expandable.length > 0 && expandable.every((key) => open.has(key));
    return expandAllHeading(
      h,
      {
        isAllExpanded,
        isCompact: density === "compact",
        onToggle: branches.onExpandedKeysChange(
          isAllExpanded ? [] : expandable,
        ),
      },
      heading,
    );
  };

  const resizer = ({ key, width, source }: DrawnColumn<T, M, R>) =>
    columnResize === undefined ||
    !resizable.slice(0, -1).some((column) => column.key === key)
      ? undefined
      : ColumnResizer(h, {
          key: keyed(`resize-${key}`),
          props: {
            label: typeof source.header === "string" ? source.header : key,
            columnKey: key,
            columns: resizable,
            trades: width?.type !== "pixel",
            maximum: columnResize.maxWidth ?? null,
          },
          onEmit: {
            Resized: ({ widths }) => columnResize.onColumnResizeEnd(widths),
          },
        });

  const colIndex = (index: number) =>
    columnWindowing === undefined ? undefined : String(index + 1);

  const headerCell = (column: DrawnColumn<T, M, R>, index: number) => {
    const { key, align, feature, source } = column;
    const resize = resizer(column);
    const heading = source.header ?? source.key;
    const place = layout.places.get(key);
    const pin = pinStyles(key, "headerCell");
    const sortKey = sortable === undefined ? undefined : sortKeyOf(source);
    const labelId = h.id("table-sort-label", keyed(key));
    const sorted =
      sortable === undefined || sortKey === undefined
        ? source.headerEnd === undefined
          ? heading
          : labelRow(
              heading,
              withStyleX(elementOf(h, "span"), headerEndStyles.end).children(
                source.headerEnd,
              ),
            )
        : sortHeading(h, {
            sortable,
            sortKey,
            column: source,
            keyed,
            labelId,
          });
    const content =
      tree?.hasExpandAllControl === true && key === treeColumnKey
        ? expandAll(tree, sorted)
        : sorted;
    const after =
      source.filter === undefined || filtering === undefined
        ? undefined
        : FilterPopover(h, {
            key: keyed(`filter-${key}`),
            props: {
              header: typeof source.header === "string" ? source.header : key,
              filter: source.filter,
              value: filtering.filters[key],
            },
            onEmit: {
              Changed: ({ value }) => filtering.onFilterChange(key, value),
            },
          });
    const actions = [
      ...(sortable === undefined || sortKey === undefined
        ? []
        : sortActions(sortable, sortKey)),
      ...(source.contextMenuActions ?? []),
    ];
    const direction = cutTextDirection(content);
    const label =
      after === undefined
        ? truncates && direction !== undefined
          ? withStyleX(elementOf(h, "span"), [
              cutHeadingStyles.label,
              truncatedTextStyles.pageAlign,
            ])
              .attr("dir", direction)
              .attr(CUT_TEXT, "")
              .children(content)
          : content
        : labelRow(content, after, direction);
    const cell = withStyleX(
      withThemeProps(elementOf(h, "th"), "table-header-cell", { density }),
      [
        headerCellStyles(look),
        feature === "expansion" && chevronHeaderCellStyles.cell,
        sortKey !== undefined && sortStyles.cell,
        after !== undefined && filterStyles.headerCellUnclipped,
        resize !== undefined && resizeHeaderStyles.cell,
        pin.xstyle,
      ],
      {
        width: place?.width,
        minWidth: place?.minWidth,
        textAlign: align,
        ...pin.style,
      },
    )
      .key(key)
      .attr("data-column-key", key)
      .attr("aria-colindex", colIndex(index))
      .attr("scope", "col")
      .attr(
        "aria-sort",
        sort.find((entry) => entry.sortKey === sortKey)?.direction,
      )
      .attr("aria-labelledby", sortKey === undefined ? undefined : labelId)
      .attr(
        "title",
        !truncates && typeof content === "string" && content.length > 0
          ? content
          : undefined,
      )
      .children(
        actions.length === 0
          ? label
          : TableContextMenu(h, {
              key: keyed(`menu-${key}`),
              label: `Column ${typeof source.header === "string" ? source.header : key}`,
              actions,
              view: (menu) =>
                menu
                  .trigger(
                    withStyleX(elementOf(h, "div"), menuTriggerStyles.trigger),
                  )
                  .children(label, menu.layer),
            }),
        resize,
      );
    return sortKey === undefined ? cell : cell.onMount(SortCell());
  };

  const grid = mode !== "table" && gridStyles.cell;
  const bodyCell = (
    row: TableItemRow<T>,
    { key, align, feature, cell }: DrawnColumn<T, M, R>,
    index: number,
  ) => {
    const pin = pinStyles(key, "bodyCell");
    return withStyleX(
      withThemeProps(elementOf(h, "td"), "table-cell", { density }),
      [
        cellStyles(look),
        feature === "expansion" && chevronCellStyles.cell,
        grid,
        pin.xstyle,
      ],
      { textAlign: align, ...pin.style },
    )
      .key(key)
      .attr("data-column-key", columnWindowing === undefined ? undefined : key)
      .attr("aria-colindex", colIndex(index))
      .children(cell(row));
  };

  const isPressable = (row: TableRow<T>) =>
    row._tag === "Group" ||
    (row._tag === "Item" &&
      (rowPress === undefined
        ? (tree?.hasRowClickExpansion === true &&
            row.isExpanded !== undefined) ||
          (rowExpansion?.hasRowClickExpansion === true &&
            row.isPanelOpen !== undefined)
        : rowPress.getIsItemPressable?.(row.item) !== false));

  const pressRow = (key: string, isKeyboard: boolean): M | undefined => {
    const row = byKey.get(key);
    if (row === undefined || row._tag === "Panel") return undefined;
    if (row._tag === "Group")
      return groupedRows === undefined
        ? undefined
        : toggleGroup(groupedRows, row.group);
    if (rowPress !== undefined)
      return isPressable(row) ? rowPress.onRowPress(row.item) : undefined;
    const own = keyOf(row.item);
    if (
      tree !== undefined &&
      row.isExpanded !== undefined &&
      (isKeyboard || tree.hasRowClickExpansion === true)
    )
      return toggleBranch(tree, own);
    if (
      rowExpansion !== undefined &&
      row.isPanelOpen !== undefined &&
      (isKeyboard || rowExpansion.hasRowClickExpansion === true)
    )
      return togglePanel(rowExpansion, own);
    return undefined;
  };

  const rowActions = (row: TableRow<T>): readonly TableContextAction<M>[] => {
    if (row._tag !== "Item") return [];
    const own = props.getContextMenuActions?.(row.item) ?? [];
    return rowExpansion === undefined || row.isPanelOpen === undefined
      ? own
      : [
          ...own,
          {
            id: "row-expansion",
            label: row.isPanelOpen ? "Collapse row" : "Expand row",
            group: "row-expansion",
            onSelect: togglePanel(rowExpansion, keyOf(row.item)),
          },
        ];
  };
  const hasRowMenus =
    rowExpansion !== undefined || props.getContextMenuActions !== undefined;
  const rowElement = (row: TableRow<T>) => {
    const gridRow = mode !== "table" && [gridRowMarker, gridStyles.row];
    if (row._tag === "Panel")
      return drawRow(h, look, { xstyle: gridRow })
        .key(row.key)
        .attr("data-expansion-panel", "")
        .attr("id", panelId(keyOf(row.item)));
    if (row._tag === "Group")
      return drawRow(h, look, {
        parity: row.parity,
        xstyle: [groupStyles.headerRow, gridRow],
      }).key(row.key);
    const key = keyOf(row.item);
    const isSelected = selectedKeys.has(key) && selection !== undefined;
    const isCurrent =
      rowPress !== undefined && (rowPress.currentKey ?? null) === key;
    const hasOpenPanel = row.isPanelOpen === true;
    const element = drawRow(h, look, {
      isBody: true,
      parity: row.parity,
      isSelected,
      isWashed:
        (isSelected && selection.hasRowHighlight !== false) || isCurrent,
      hasOpenPanel,
      xstyle: [
        gridRow,
        isPressable(row) && gridStyles.pressable,
        props.getRowXstyle?.(row.item, {
          isSelected,
          isCurrent,
          isExpanded: hasOpenPanel || row.isExpanded === true,
        }),
      ],
    })
      .key(row.key)
      .attr(ROW_MENU, rowActions(row).length > 0 ? "" : undefined)
      .attr("aria-current", isCurrent ? "true" : undefined)
      .attr(
        "aria-selected",
        isSelectable(row.item)
          ? isSelected
            ? "true"
            : mode === "table"
              ? undefined
              : "false"
          : undefined,
      );
    const ref = props.getRowRef?.(row.item);
    return ref === undefined ? element : element.ref(ref);
  };

  type Spans = readonly TableColumnSpan<DrawnColumn<T, M, R>>[];
  const gapCell = (tag: "th" | "td", { key, width }: TableColumnGap) =>
    elementOf(h, tag)
      .key(key)
      .attr("aria-hidden", "true")
      .style({ width, padding: "0" });
  const rowCells = (row: TableRow<T>, spans: Spans): View.Input<M, R> => {
    if (row._tag === "Item")
      return spans.map((span) =>
        span._tag === "Gap"
          ? gapCell("td", span)
          : bodyCell(row, span.column, span.index),
      );
    const spanning = elementOf(h, "td").attr("colspan", String(spans.length));
    if (row._tag === "Group")
      return groupedRows === undefined
        ? null
        : withStyleX(spanning, [groupStyles.headerCell, grid]).children(
            groupHeading(
              h,
              {
                key: row.group,
                items: row.items,
                isCollapsed: !row.isExpanded,
              },
              groupedRows.renderGroupHeader,
              toggleGroup(groupedRows, row.group),
            ),
          );
    return rowExpansion === undefined
      ? null
      : panelCell(rowExpansion, row.item, spans);
  };

  const panelCell = (
    panels: TableRowExpansion<T, M, R>,
    item: T,
    spans: Spans,
    motion?: ElementOf<M, "div">,
  ) => {
    const cell = withStyleX(
      elementOf(h, "td").attr("colspan", String(spans.length)),
      [
        expansionStyles.expandedCell,
        motion !== undefined && panelMotionStyles.cell,
        panels.panelVariant === "muted" && expansionStyles.mutedPanel,
        panelIndentStyles[density],
        look.hasRowDividers && panelDividerStyles.panelCell,
        grid,
      ],
    );
    const content = panels.renderExpanded(item);
    return cell.children(
      motion === undefined
        ? content
        : motion.children(
            withStyleX(elementOf(h, "div"), panelMotionStyles.content).children(
              content,
            ),
          ),
    );
  };

  const isAnimated = rowExpansion?.isAnimated === true;
  const animatedPanel = (
    panels: TableRowExpansion<T, M, R>,
    row: TableItemRow<T>,
    spans: Spans,
    place: (element: ElementOf<M, "tr">, key: string) => ElementOf<M, "tr">,
  ) =>
    KitCollapsible.Collapsible(h, {
      key: keyed(`panel-${row.key}`),
      props: { open: row.isPanelOpen === true },
      view: (collapsible) => {
        const motion = collapsible.panel(
          withStyleX(elementOf(h, "div"), panelMotionStyles.panel),
        );
        // A component draws one element, so a closed panel leaves a hidden row.
        if (motion === undefined) return h.tr.attr("hidden", "");
        const panel = panelRowOf(row, keyOf(row.item));
        return place(rowElement(panel), panel.key).children(
          panelCell(panels, row.item, spans, motion),
        );
      },
    });

  const isFlat =
    groupedRows === undefined &&
    tree === undefined &&
    rowExpansion === undefined;
  const rowCount =
    props.rowCount ??
    (infiniteScroll?.hasMore === true
      ? -1
      : isFlat && pagination?.totalItems !== undefined
        ? pagination.totalItems + 1
        : undefined);
  const numbersRows =
    props.rowIndexStart !== undefined || rowCount !== undefined;
  const firstRowIndex =
    props.rowIndexStart ??
    (props.rowCount !== undefined && windowing === undefined
      ? 1
      : pageStart + 2);
  const headerRow = (spans: Spans) => {
    const row = drawRow(h, look, {
      xstyle: columnResize !== undefined && resizeHeaderStyles.row,
    })
      .attr(
        "aria-rowindex",
        (windowing !== undefined || numbersRows) && firstRowIndex > 1
          ? "1"
          : undefined,
      )
      .children(
        spans.map((span) =>
          span._tag === "Gap"
            ? gapCell("th", span)
            : headerCell(span.column, span.index),
        ),
      );
    return columnResize === undefined ? row : row.onMount(TrackEdges());
  };
  const tbody = withThemeProps(elementOf(h, "tbody"), "table-body", {});
  const emptyRow = (spans: Spans) =>
    props.emptyState === false ||
    (props.emptyState === undefined && infiniteScroll?.isLoading === true)
      ? null
      : h.tr.children(
          h.td
            .attr("colspan", String(spans.length))
            .children(
              props.emptyState ??
                EmptyState(h, { title: "No data", isCompact: true }),
            ),
        );
  const table = tableElement(h, props, layout.minWidth)
    .attr(
      "aria-colcount",
      columnWindowing === undefined ? undefined : String(columns.length),
    )
    .attr(
      "aria-multiselectable",
      selection !== undefined && mode !== "table" ? "true" : undefined,
    );
  const columnWindow = {
    keys: columns.map(({ key }) => key),
    floors: columns.map(({ key }) => layout.places.get(key)?.floor ?? 0),
    pinned: layout.pinned,
  };

  return HeldTable(h, {
    key: props.key,
    props: {
      rows: rows.map((row) => ({
        key: row.key,
        level: row.level,
        parentKey: row.parentKey,
        posInSet: row._tag === "Panel" ? null : row.posInSet,
        setSize: row._tag === "Panel" ? null : row.setSize,
        isExpanded: row._tag === "Panel" ? null : (row.isExpanded ?? null),
      })),
      mode,
      isWindowed: windowing !== undefined,
      hasMore: infiniteScroll?.hasMore === true,
      isLoading: infiniteScroll?.isLoading === true,
      columnWindow: columnWindowing === undefined ? null : columnWindow,
      hasRowMenus,
    },
    onEmit: {
      RequestedToggle: ({ key }) => {
        const row = byKey.get(key);
        return row?._tag === "Group" && groupedRows !== undefined
          ? toggleGroup(groupedRows, row.group)
          : row?._tag === "Item" && tree !== undefined
            ? toggleBranch(tree, keyOf(row.item))
            : undefined;
      },
      Pressed: ({ key, isKeyboard }) => pressRow(key, isKeyboard),
      RequestedSelect: ({ key }) => {
        const row = byKey.get(key);
        return row?._tag === "Item" &&
          selection !== undefined &&
          isSelectable(row.item) &&
          isEnabled(row.item)
          ? selection.onSelectionChange(
              toggleKey(selection.selectedKeys, keyOf(row.item)),
            )
          : undefined;
      },
      RequestedMore: () => infiniteScroll?.onLoadMore,
    },
    view: (held) => {
      const drawTable = () => {
        const region = scrollRegion(h, props, {
          fits: held.overflowsInline === false,
          isWindowed: windowing !== undefined,
          pinsStart: pins.some(({ side }) => side === "start"),
          pinsEnd: pins.some(({ side }) => side === "end"),
        });
        const spans = columnSpans(
          columns,
          columnWindowing === undefined
            ? columns.map((_, index) => index)
            : mountedColumns(
                columnWindow,
                held.columnView ?? {
                  scrolled: 0,
                  width: columnWindowing.initialViewportWidth,
                },
                held.focusedColumn,
              ),
          columnWindow.floors,
        );
        const header =
          columns.length > 0 &&
          withThemeProps(elementOf(h, "thead"), "table-header", {}).children(
            headerRow(spans),
          );
        const target = held.menuTarget;
        const aimed = target === null ? undefined : byKey.get(target.key);
        const rowMenu = (drawn: View.Input<M, R>) =>
          TableContextMenu(h, {
            key: keyed("row-menu"),
            label: "Row actions",
            actions: aimed === undefined ? [] : rowActions(aimed),
            anchor: target?.anchor,
            view: ({ trigger, layer }) =>
              withStyleX(elementOf(h, "div"), pagedStyles.contents).children(
                trigger(
                  withStyleX(elementOf(h, "div"), menuTriggerStyles.rows),
                ).children(drawn),
                layer,
              ),
          });
        const content = (drawn: View.Input<M, R>) =>
          h.div
            .attr("data-scroll-content", "")
            .style({ overflow: "visible" })
            .children(
              hasRowMenus ? rowMenu(drawn) : drawn,
              truncates && CutTextTip(h, {}),
              infiniteScroll !== undefined &&
                loadMoreSurface(h, infiniteScroll, held),
            );
        if (windowing === undefined || rows.length === 0) {
          const place = (element: ElementOf<M, "tr">, key: string) => {
            const index = rows.findIndex((row) => row.key === key);
            return held
              .row(element, key)
              .attr(
                "aria-rowindex",
                numbersRows && index !== -1
                  ? String(firstRowIndex + index)
                  : undefined,
              );
          };
          return held.viewport(region).children(
            content(
              held
                .table(table)
                .attr(
                  "aria-rowcount",
                  numbersRows ? String(rowCount ?? -1) : undefined,
                )
                .children(
                  header,
                  tbody.children(
                    rows.length === 0
                      ? emptyRow(spans)
                      : rows.flatMap((row, index) => {
                          if (row._tag === "Panel" && isAnimated) return [];
                          const drawn = place(rowElement(row), row.key)
                            // A closed panel's hidden row comes after it.
                            .attr(
                              "data-table-final-row",
                              isAnimated && index === rows.length - 1
                                ? "true"
                                : undefined,
                            )
                            .children(rowCells(row, spans));
                          return row._tag === "Item" &&
                            rowExpansion !== undefined &&
                            isAnimated &&
                            row.isPanelOpen !== undefined
                            ? [
                                drawn,
                                animatedPanel(rowExpansion, row, spans, place),
                              ]
                            : [drawn];
                        }),
                  ),
                ),
            ),
          );
        }
        const { rowHeight, initialViewportHeight = 0 } = windowing;
        return KitVirtualList.VirtualList(h, {
          props: {
            keys: rows.map(({ key }) => key),
            itemSize: rowHeight,
            initialCount: Math.ceil(initialViewportHeight / rowHeight) + 4,
            firstPosition: firstRowIndex,
            setSize: rowCount ?? firstRowIndex + rows.length - 1,
            scrollTo: held.scrollTo,
          },
          view: (list) => {
            const tabStop = held.tabStopOf(
              list.items.flatMap((index) => rows[index]?.key ?? []),
            );
            return held.viewport(list.viewport(region)).children(
              content(
                held
                  .table(list.table(table))
                  .attr(
                    "aria-rowcount",
                    String(rowCount ?? firstRowIndex + rows.length - 1),
                  )
                  .children(
                    header,
                    list.list(tbody).children(
                      list.items.flatMap((index) => {
                        const row = rows[index];
                        return row === undefined
                          ? []
                          : [
                              list
                                .item({
                                  element: held.row(
                                    rowElement(row),
                                    row.key,
                                    tabStop,
                                  ),
                                  index,
                                })
                                .attr(
                                  "data-table-final-row",
                                  index === rows.length - 1 ? "true" : "false",
                                )
                                .children(rowCells(row, spans)),
                            ];
                      }),
                    ),
                  ),
              ),
            );
          },
        });
      };
      return pagination === undefined
        ? drawTable()
        : withStyleX(elementOf(h, "div"), pagedStyles.contents).children(
            pageControls(h, pagination, "above"),
            drawTable(),
            pageControls(h, pagination, "below"),
          );
    },
  });
};
