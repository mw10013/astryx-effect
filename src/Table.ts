// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Table`, ported from Astryx 0.7.35 `Table/Table.tsx`, the
 * data-driven mode of `Table/BaseTable.tsx`, and the cells and rows it draws
 * (`TableHeaderCell.tsx`, `TableCell.tsx`, `TableRow.tsx`,
 * `table.stylex.ts`), to an Effect UI view function: a scroll region holding
 * a `<table>` with one header row and a body row per item of `data`. The
 * styles are copied, since Astryx keeps them private. Column widths are
 * Astryx's own `proportional`, `pixel` and `resolveColumnWidths`, from
 * `@astryxdesign/core/Table/utils`.
 *
 * Sorting is `Table/plugins/sortable/useTableSortable.tsx`'s header control,
 * taken from its config as `sort`, `onSortChange`, `allowUnsortedState` and
 * `isMultiSortEnabled`: a sortable column's label is followed by a Sort
 * `IconButton` that the label names and that the next press describes, a press
 * on the cell outside its controls presses it, and the header cell carries
 * `aria-sort` while its column sorts. A press sends `onSortChange` with the
 * next sort state, so the state lives in the caller's Model. A press replaces
 * the sort with its column; with `isMultiSortEnabled`, a Shift press adds its
 * column after the others, or turns or drops it in place, and while more than
 * one column sorts, each sorted heading shows its rank and describes it as
 * "Priority 1 of 2". The table draws `data` in the order given, as Astryx's
 * plugin does; `sortTableData` is `useTableSortableState`'s sort, to order it.
 *
 * Filtering is `Table/plugins/filtering/useTableFiltering.tsx`'s popover
 * variant, taken from its config as `filters` and `onFilterChange`: a column
 * with a `filter` gets Astryx's funnel after its heading, which opens a
 * popover with the column's control, Reset and Apply. The popover keeps its
 * own open state and draft, as Astryx's does, and Apply or Reset sends
 * `onFilterChange` with the column's key and new value, so the filters live
 * in the caller's Model; `setTableFilter` is `useTableFilterState`'s update.
 * The table draws `data` as given; `filterTableData` is `toSearchFilters`
 * with `applyFilters`, to drop the rows that don't match.
 *
 * Selection is `Table/plugins/selection/useTableSelection.tsx` with
 * `useTableSelectionState`'s bookkeeping, taken as `selectedKeys`,
 * `onSelectionChange`, `getIsItemSelectable`, `getIsItemEnabled`,
 * `getRowLabel` and `hasRowHighlight`: a first column of `CheckboxInput`s,
 * the header's selecting every enabled row and showing the indeterminate
 * state while some are selected. A press sends `onSelectionChange` with the
 * next keys, so the selection lives in the caller's Model; a key outside
 * `data`, or a disabled row's, stays as it is, as Astryx's does. A selected
 * row carries `aria-selected` and Astryx's accent wash.
 * `TableSelectionToolbar.ts` is the bar of bulk actions that goes with it.
 *
 * The rest is presentational: the kit has no table module. A column's
 * `renderCell` returns Effect UI content where Astryx's returns React nodes.
 * A column's `headerEnd`, which Astryx lacks, draws after the heading and
 * outside its label, so a control there, such as an `InfoTip`, stays out of
 * the column's and its Sort button's names. Rows are keyed by `idKey`, or by
 * position without it.
 *
 * Left out: the sort actions of a header's context menu; the `inline` and
 * `inline-compact` filter variants, whose controls clear with `hasClear`,
 * which the `TextInput` and `Selector` ports leave out; a column's filter as
 * a field of a PowerSearch config, with an operator other than the field's
 * default (a column's `filter` is the operator value itself); the
 * `enum_list`, `date_absolute`, `time`, `string_list` and `entity_list`
 * filters; row and column virtualization (`virtualization`), column resizing
 * (`useTableColumnResize`), and every other plugin (`plugins`:
 * pagination, column settings, sticky columns, grouped rows, tree data, row
 * expansion, row status, row index, infinite scroll); children mode
 * (`TableHeader`, `TableBody`, `TableFooter`, `TableRow`, `TableCell`,
 * `TableHeaderCell`); cell and header context menus; the scroll region's
 * measured tab stop (a browser that makes scrollers
 * focusable still reaches it, with Astryx's ring) and its `clip` overflow
 * while nothing overflows (here it is always `auto`); a cut heading's
 * keyboard-focus tooltip and a cut cell's hover tooltip; the divider a row
 * draws while it glides to a new place; a nested table's inherited
 * appearance.
 */

import {
  capitalize,
  type ColumnWidth,
  generateColumns,
  pixel,
  resolveColumnWidths,
} from "@astryxdesign/core/Table/utils";
import {
  borderVars,
  colorVars,
  durationVars,
  easeVars,
  focusVars,
  fontWeightVars,
  spacingVars,
  typeScaleVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Html from "effect/ui/html/Html";
import * as KitButton from "effect/ui/kit/Button";
import * as Mount from "effect/ui/Mount";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";

import { Button } from "./Button.ts";
import { CheckboxInput } from "./CheckboxInput.ts";
import { EmptyState } from "./EmptyState.ts";
import { Icon } from "./Icon.ts";
import { IconButton } from "./IconButton.ts";
import {
  elementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { LOCALE } from "./locale.ts";
import { NumberInput } from "./NumberInput.ts";
import { Popover } from "./Popover.ts";
import { scrollEdgeFade } from "./scrollEdgeFade.ts";
import { Selector } from "./Selector.ts";
import { tableRowMarker } from "./tableRowMarker.stylex.ts";
import { Text } from "./Text.ts";
import { cutTextDirection, truncatedTextStyles } from "./textDirection.ts";
import { TextInput } from "./TextInput.ts";

export { pixel, proportional } from "@astryxdesign/core/Table/utils";
export type {
  ColumnWidth,
  PixelWidth,
  ProportionalWidth,
} from "@astryxdesign/core/Table/utils";

export type TableDensity = "compact" | "balanced" | "spacious";
export type TableDividers = "rows" | "columns" | "grid" | "none";
export type TableVerticalAlign = "middle" | "top" | "bottom";
export type TableTextOverflow = "wrap" | "truncate";
export type TableColumnAlign = "start" | "center" | "end";

/** Astryx's `TableSortDirection`. */
export type TableSortDirection = "ascending" | "descending";

/** Astryx's `TableSortEntry`: one column's sort key and direction. */
export interface TableSortEntry {
  readonly sortKey: string;
  readonly direction: TableSortDirection;
}

/**
 * Astryx's `TableSortState`: the entries in priority order, the first the
 * primary sort; empty when nothing sorts.
 */
export type TableSortState = readonly TableSortEntry[];

/** Astryx's `TableSortableColumnConfig`. */
export interface TableSortableColumnConfig {
  /** The key the column sorts by, in `sort`; the column's `key` by default. */
  readonly sortKey?: string | undefined;
}

/** Astryx's `TableSortComparator`: orders two rows ascending. */
export type TableSortComparator<T> = (a: T, b: T) => number;

/**
 * Astryx's `TableFilterValue` for the filters this port draws: a text or an
 * enum filter's string, a number filter's number.
 */
export const TableFilterValue = Schema.Union([Schema.String, Schema.Number]);
export type TableFilterValue = typeof TableFilterValue.Type;

/**
 * Astryx's `TableFilterState`: each filtered column's value by its key. A
 * column with no entry is not filtered.
 */
export type TableFilterState = Readonly<Record<string, TableFilterValue>>;

/** An option of an `enum` filter. */
export const TableFilterOption = Schema.Struct({
  value: Schema.String,
  label: Schema.String,
});
export type TableFilterOption = typeof TableFilterOption.Type;

/**
 * A column's filter: the operator value a PowerSearch field gives Astryx's
 * `filter`, with its field's default operator. `string` matches text that
 * contains the value, ignoring case; `integer` and `float` match an equal
 * number; `enum` matches one of `values`.
 */
export const TableColumnFilter = Schema.Union([
  Schema.Struct({ type: Schema.Literal("string") }),
  Schema.Struct({
    type: Schema.Literals(["integer", "float"]),
    minValue: Schema.optional(Schema.Number),
    maxValue: Schema.optional(Schema.Number),
  }),
  Schema.Struct({
    type: Schema.Literal("enum"),
    values: Schema.Array(TableFilterOption),
  }),
]);
export type TableColumnFilter = typeof TableColumnFilter.Type;

/** One column: its data key, heading, width, alignment and cell content. */
export interface TableColumn<T, M, R = never> {
  /** Names the column and the field its default cell shows. */
  readonly key: string;
  /** The heading; the key by default. */
  readonly header?: View.Input<M, R> | undefined;
  /** Content after the heading, outside the column's and Sort button's names. */
  readonly headerEnd?: View.Input<M, R> | undefined;
  /**
   * `proportional(n)` shares the free space by weight, `pixel(n)` is fixed.
   * Without one, the column is `proportional(1)` with a 60px floor.
   */
  readonly width?: ColumnWidth | undefined;
  /** The heading's and cells' text alignment; `start` by default. */
  readonly align?: TableColumnAlign | undefined;
  /**
   * A row's cell content; the field at `key`, as text, by default. A kit
   * component in a cell, such as `ProgressBar`, takes the row's id as its
   * `key`: Effect UI tells a component's children apart by name and key.
   */
  readonly renderCell?: ((item: T) => View.Input<M, R>) | undefined;
  /**
   * The heading becomes a sort control: `true` sorts by `key`, an object by
   * its `sortKey`. Takes effect with the table's `onSortChange`.
   */
  readonly sortable?: boolean | TableSortableColumnConfig | undefined;
  /**
   * The heading gets a filter control for the field at `key`. Takes effect
   * with the table's `onFilterChange`.
   */
  readonly filter?: TableColumnFilter | undefined;
}

export interface TableProps<M, T extends object, R = never> {
  /** Names the table under its parent; two tables there each need one. */
  readonly key?: string | undefined;
  /** The rows, one per item. */
  readonly data?: readonly T[] | undefined;
  /** The columns; without them, one per key of the first item. */
  readonly columns?: readonly TableColumn<T, M, R>[] | undefined;
  /** A row's identity: the field that holds it, or a function of the item. */
  readonly idKey?:
    | (keyof T & string)
    | ((item: T) => string | number)
    | undefined;
  /** The cells' padding; `balanced` by default. */
  readonly density?: TableDensity | undefined;
  /** Lines between rows, columns, both or none; `rows` by default. */
  readonly dividers?: TableDividers | undefined;
  /** A background wash on every second body row. */
  readonly isStriped?: boolean | undefined;
  /** A background on the body row under a pointer. */
  readonly hasHover?: boolean | undefined;
  /** The body cells' vertical alignment; `middle` by default. */
  readonly verticalAlign?: TableVerticalAlign | undefined;
  /** Long cell text wraps, or is cut to one line; `wrap` by default. */
  readonly textOverflow?: TableTextOverflow | undefined;
  /** Shown when `data` is empty; `false` shows nothing. "No data" by default. */
  readonly emptyState?: View.Input<M, R> | false | undefined;
  /** The first body row's `aria-rowindex`; setting it numbers the rows. */
  readonly rowIndexStart?: number | undefined;
  /** The `aria-rowcount` of the whole data set; setting it numbers the rows. */
  readonly rowCount?: number | undefined;
  /** Names the table and its scroll region. */
  readonly "aria-label"?: string | undefined;
  /** Names the table and its scroll region by another element's id. */
  readonly "aria-labelledby"?: string | undefined;
  /** The current sort, which the sortable headings show; empty by default. */
  readonly sort?: TableSortState | undefined;
  /**
   * The message a sortable heading's press sends, from the next sort state.
   * Without it, no heading is a sort control.
   */
  readonly onSortChange?: ((sort: TableSortState) => M) | undefined;
  /**
   * A press on a descending column clears the sort, so a column cycles
   * ascending, descending, unsorted; with `false` it cycles ascending,
   * descending. `true` by default.
   */
  readonly allowUnsortedState?: boolean | undefined;
  /**
   * A Shift press on a sortable heading adds its column to the sort, or
   * turns or drops it where it is, instead of replacing the sort.
   */
  readonly isMultiSortEnabled?: boolean | undefined;
  /**
   * The selected rows' keys, as `idKey` gives them, or their positions
   * without it. Keys outside `data` stay selected.
   */
  readonly selectedKeys?: readonly string[] | undefined;
  /**
   * The message a selection checkbox's press sends, from the next selected
   * keys. Without it, the table has no selection column.
   */
  readonly onSelectionChange?:
    | ((selectedKeys: readonly string[]) => M)
    | undefined;
  /** `false` leaves a row without a checkbox and out of select-all. */
  readonly getIsItemSelectable?: ((item: T) => boolean) | undefined;
  /**
   * `false` disables a row's checkbox; select-all keeps its state as it is.
   */
  readonly getIsItemEnabled?: ((item: T) => boolean) | undefined;
  /** Names a row's checkbox "Select <label>"; "Select row" without it. */
  readonly getRowLabel?: ((item: T) => string) | undefined;
  /** A selected row's accent wash; `true` by default. */
  readonly hasRowHighlight?: boolean | undefined;
  /** The current filters, which the filter controls show; none by default. */
  readonly filters?: TableFilterState | undefined;
  /**
   * The message a filter control's Apply or Reset sends, from the column's
   * key and its new value, `null` to clear it. Without it, no heading has a
   * filter control.
   */
  readonly onFilterChange?:
    | ((columnKey: string, value: TableFilterValue | null) => M)
    | undefined;
  /** StyleX styles merged after the `<table>`'s own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const TableOmittedProps = {
  plugins: {
    rule: "out-of-scope",
    reason:
      "Resizing, pagination and the other plugins. Sorting is `sort`, `onSortChange`, `allowUnsortedState` and `isMultiSortEnabled`, `useTableSortable`'s config; filtering is `filters` and `onFilterChange`, `useTableFiltering`'s; selection is `selectedKeys`, `onSelectionChange`, `getIsItemSelectable`, `getIsItemEnabled`, `getRowLabel` and `hasRowHighlight`, `useTableSelection`'s and `useTableSelectionState`'s.",
  },
  virtualization: {
    rule: "out-of-scope",
    reason: "Windowing the rows or columns of a large table.",
  },
  children: {
    rule: "out-of-scope",
    reason:
      "Children mode, a table composed from `TableHeader`, `TableBody` and `TableRow`.",
  },
  accessibility: {
    rule: "out-of-scope",
    reason: "A keyboard grid, a feature of its own.",
  },
  scrollWrapper: {
    rule: "react-runtime",
    reason:
      "A React component in place of the scroll container, for plugin chrome around it.",
  },
} satisfies OmittedProps;

// Copied from Astryx 0.7.35 `Table/Table.tsx`.
const scrollWrapperStyles = stylex.create({
  base: {
    overflowX: "auto",
    WebkitOverflowScrolling: "touch",
  },
  containerBleed: {
    marginInlineStart: "calc(-1 * var(--container-padding-inline-start, 0px))",
    marginInlineEnd: "calc(-1 * var(--container-padding-inline-end, 0px))",
    width:
      "calc(100% + var(--container-padding-inline-start, 0px) + var(--container-padding-inline-end, 0px))",
    marginTop: {
      default: null,
      ":first-child": "calc(-1 * var(--_container-bleed-block-start, 0px))",
    },
    marginBottom: {
      default: null,
      ":last-child": "calc(-1 * var(--_container-bleed-block-end, 0px))",
    },
    borderStartStartRadius: {
      default: "0px",
      ":first-child": "var(--container-corner-start-start, 0px)",
    },
    borderStartEndRadius: {
      default: "0px",
      ":first-child": "var(--container-corner-start-end, 0px)",
    },
    borderEndStartRadius: {
      default: "0px",
      ":last-child": "var(--container-corner-end-start, 0px)",
    },
    borderEndEndRadius: {
      default: "0px",
      ":last-child": "var(--container-corner-end-end, 0px)",
    },
  },
  focusRingInset: {
    outlineOffset: {
      default: null,
      ":focus-visible": `calc(-1 * (${focusVars["--focus-outline-width"]} + ${borderVars["--border-width"]}))`,
    },
  },
});

// Copied from Astryx 0.7.35 `Table/BaseTable.tsx` and `Table/Table.tsx`.
export const tableStyles = stylex.create({
  table: {
    width: "100%",
    borderCollapse: "collapse",
    borderSpacing: "0",
    tableLayout: "fixed",
    "--_table-cell-word-break": "break-word",
    "--_table-header-white-space": "normal",
  },
  base: {
    fontFamily: "inherit",
    color: colorVars["--color-text-primary"],
  },
});

// Copied from Astryx 0.7.35 `Table/table.stylex.ts`.
export const overflowStyles = stylex.create({
  cell: {
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    maxWidth: "0",
  },
});

const wrapStyles = stylex.create({
  cell: {
    overflow: "hidden",
    overflowWrap: "break-word",
    wordBreak: "var(--_table-cell-word-break, normal)",
  },
});

const headerOverflowStyles = stylex.create({
  cell: {
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "var(--_table-header-white-space, normal)",
    overflowWrap: "break-word",
    wordBreak: "var(--_table-cell-word-break, normal)",
  },
});

const cutHeadingStyles = stylex.create({
  label: {
    display: "block",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
});

const containerEdgeStyles = stylex.create({
  compact: {
    paddingInlineStart: {
      default: null,
      ":first-child": `max(var(--container-padding-inline-start, ${spacingVars["--spacing-2"]}), ${spacingVars["--spacing-2"]})`,
    },
    "--_table-edge-inline-end": {
      default: "initial",
      ":last-child": `max(var(--container-padding-inline-end, ${spacingVars["--spacing-2"]}), ${spacingVars["--spacing-2"]})`,
    },
    paddingInlineEnd: {
      default: null,
      ":last-child": "var(--_table-edge-inline-end)",
    },
  },
  balanced: {
    paddingInlineStart: {
      default: null,
      ":first-child": `max(var(--container-padding-inline-start, ${spacingVars["--spacing-3"]}), ${spacingVars["--spacing-2"]})`,
    },
    "--_table-edge-inline-end": {
      default: "initial",
      ":last-child": `max(var(--container-padding-inline-end, ${spacingVars["--spacing-3"]}), ${spacingVars["--spacing-2"]})`,
    },
    paddingInlineEnd: {
      default: null,
      ":last-child": "var(--_table-edge-inline-end)",
    },
  },
  spacious: {
    paddingInlineStart: {
      default: null,
      ":first-child": `max(var(--container-padding-inline-start, ${spacingVars["--spacing-4"]}), ${spacingVars["--spacing-2"]})`,
    },
    "--_table-edge-inline-end": {
      default: "initial",
      ":last-child": `max(var(--container-padding-inline-end, ${spacingVars["--spacing-4"]}), ${spacingVars["--spacing-2"]})`,
    },
    paddingInlineEnd: {
      default: null,
      ":last-child": "var(--_table-edge-inline-end)",
    },
  },
});

// Copied from Astryx 0.7.35 `Table/TableHeaderCell.tsx`.
export const headerDensityStyles = stylex.create({
  compact: {
    paddingBlock: spacingVars["--spacing-1"],
    "--_table-header-inline": spacingVars["--spacing-2"],
    paddingInline: "var(--_table-header-inline)",
    "--_table-header-end-room":
      "var(--_table-edge-inline-end, var(--_table-header-inline))",
    fontSize: typeScaleVars["--text-label-size"],
    lineHeight: typeScaleVars["--text-label-leading"],
    boxSizing: "border-box",
  },
  balanced: {
    paddingBlock: spacingVars["--spacing-2"],
    "--_table-header-inline": spacingVars["--spacing-3"],
    paddingInline: "var(--_table-header-inline)",
    "--_table-header-end-room":
      "var(--_table-edge-inline-end, var(--_table-header-inline))",
    fontSize: typeScaleVars["--text-label-size"],
    lineHeight: typeScaleVars["--text-label-leading"],
    boxSizing: "border-box",
  },
  spacious: {
    paddingBlock: spacingVars["--spacing-3"],
    "--_table-header-inline": spacingVars["--spacing-4"],
    paddingInline: "var(--_table-header-inline)",
    "--_table-header-end-room":
      "var(--_table-edge-inline-end, var(--_table-header-inline))",
    fontSize: typeScaleVars["--text-label-size"],
    lineHeight: typeScaleVars["--text-label-leading"],
    boxSizing: "border-box",
  },
});

export const headerStyles = stylex.create({
  cell: {
    fontWeight: fontWeightVars["--font-weight-semibold"],
    color: colorVars["--color-text-secondary"],
    textAlign: "start",
  },
  divider: {
    "--_table-row-divider-width": borderVars["--border-width"],
    borderBottomWidth: borderVars["--border-width"],
    borderBottomStyle: "solid",
    borderBottomColor: colorVars["--color-border"],
  },
});

// Copied from Astryx 0.7.35 `Table/TableCell.tsx`.
export const cellDensityStyles = stylex.create({
  compact: {
    paddingBlock: spacingVars["--spacing-1"],
    paddingInline: spacingVars["--spacing-2"],
    fontSize: typeScaleVars["--text-body-size"],
    lineHeight: typeScaleVars["--text-body-leading"],
    boxSizing: "border-box",
  },
  balanced: {
    paddingBlock: spacingVars["--spacing-2"],
    paddingInline: spacingVars["--spacing-3"],
    fontSize: typeScaleVars["--text-body-size"],
    lineHeight: typeScaleVars["--text-body-leading"],
    boxSizing: "border-box",
  },
  spacious: {
    paddingBlock: spacingVars["--spacing-3"],
    paddingInline: spacingVars["--spacing-4"],
    fontSize: typeScaleVars["--text-body-size"],
    lineHeight: typeScaleVars["--text-body-leading"],
    boxSizing: "border-box",
  },
});

export const dividerRowStyles = stylex.create({
  cell: {
    "--_table-row-divider-width": {
      default: `var(--_table-open-row-divider-width, ${borderVars["--border-width"]})`,
      [stylex.when.ancestor(":last-child", tableRowMarker)]: "0px",
    },
    borderBottomWidth: {
      default: `var(--_table-open-row-divider-width, ${borderVars["--border-width"]})`,
      [stylex.when.ancestor(
        ':last-child:not([data-table-final-row="false"])',
        tableRowMarker,
      )]: "0",
      [stylex.when.ancestor('[data-table-final-row="true"]', tableRowMarker)]:
        "0",
    },
    borderBottomStyle: "solid",
    borderBottomColor: colorVars["--color-border"],
  },
});

// The same in `TableCell.tsx` and `TableHeaderCell.tsx`.
export const dividerColumnStyles = stylex.create({
  cell: {
    borderInlineEndWidth: {
      default: borderVars["--border-width"],
      ":last-child": "0",
    },
    borderInlineEndStyle: "solid",
    borderInlineEndColor: colorVars["--color-border"],
  },
});

// Copied from Astryx 0.7.35 `Table/plugins/sortable/useTableSortable.tsx`.
const sortStyles = stylex.create({
  cell: {
    overflow: "visible",
  },
  row: {
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-1"],
    width: "max-content",
    minWidth: "100%",
    maxWidth: "calc(100% + var(--_table-header-end-room, 0px))",
    textAlign: "inherit",
  },
  label: {
    minWidth: 0,
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  rowAlignCenter: {
    justifyContent: "center",
  },
  rowAlignEnd: {
    justifyContent: "flex-end",
  },
  button: {
    marginInlineStart: `calc(${focusVars["--focus-outline-width"]} + ${focusVars["--focus-outline-offset"]})`,
    zIndex: 1,
  },
  buttonUnsorted: {
    opacity: {
      default: 0.35,
      ":is(th:hover *)": { default: null, "@media (hover: hover)": 1 },
      ":focus-visible": 1,
    },
  },
  rank: {
    flexShrink: 0,
    fontSize: 10,
    lineHeight: "1",
    color: colorVars["--color-text-accent"],
  },
});

// Copied from Astryx 0.7.35 `Table/tableHeaderControl.stylex.ts`: the box of
// the Sort button and the filter trigger beside a heading's label.
const headerControlStyles = stylex.create({
  tiny: {
    height: "1.25rem",
    flexShrink: 0,
  },
});

const headerEndStyles = stylex.create({
  end: {
    display: "inline-flex",
    flexShrink: 0,
  },
});

// Copied from Astryx 0.7.35 `Table/BaseTable.tsx`: the row that holds a
// heading's label and the controls after it.
const labelRowStyles = stylex.create({
  row: {
    display: "inline-flex",
    alignItems: "center",
    gap: spacingVars["--spacing-1"],
    minWidth: 0,
    maxWidth: "calc(100% + var(--_table-header-end-room, 0px))",
  },
  label: {
    "--_table-header-end-room": "0px",
    minWidth: 0,
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
});

// Copied from Astryx 0.7.35 `ContextMenu/ContextMenu.tsx` and
// `Table/TableHeaderCell.tsx`: the block a sortable heading's sort menu opens
// from, unpositioned inside a table. The port leaves the menu out and keeps
// its block, which holds the heading's row off the cell's own ellipsis.
const menuTriggerStyles = stylex.create({
  trigger: {
    position: "static",
    WebkitTouchCallout: "none",
    WebkitUserSelect: "none",
    userSelect: "none",
  },
});

// Copied from Astryx 0.7.35 `Table/plugins/filtering/useTableFiltering.tsx`.
const filterStyles = stylex.create({
  afterPopover: {
    display: "flex",
    alignItems: "center",
    flexShrink: 0,
    position: "relative",
    zIndex: 1,
  },
  headerCellUnclipped: {
    overflow: "visible",
  },
  triggerInactive: {
    opacity: {
      default: 0.35,
      ":is(th:hover *)": { default: null, "@media (hover: hover)": 1 },
      ":focus-visible": 1,
    },
  },
  popoverContent: {
    width: "240px",
  },
  popoverActions: {
    display: "flex",
    gap: spacingVars["--spacing-2"],
    marginTop: spacingVars["--spacing-2"],
  },
  popoverActionsSpacer: {
    flex: 1,
  },
});

// Copied from Astryx 0.7.35 `Table/plugins/selection/useTableSelection.tsx`.
const selectionStyles = stylex.create({
  center: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
});

const SELECTION_COLUMN_KEY = "__xds_selection";

// Copied from Astryx 0.7.35 `Table/rowPaint.ts`: the wash on a selected row.
const SELECTED_WASH = colorVars["--color-accent-muted"];

const verticalAlignStyles = stylex.create({
  middle: { verticalAlign: "middle" },
  top: { verticalAlign: "top" },
  bottom: { verticalAlign: "bottom" },
});

// Copied from Astryx 0.7.35 `Table/TableRow.tsx`.
const NOT_PANEL_ROW = ":nth-child(even of :not([data-expansion-panel]))";
const ROW_HOVER = ':hover:where(:not(:disabled,[aria-disabled="true"]))';

const rowStyles = stylex.create({
  openRowDivider: {
    "--_table-open-row-divider-width": "initial",
  },
  striped: {
    backgroundColor: {
      default: null,
      [NOT_PANEL_ROW]: colorVars["--color-background-muted"],
    },
    "--table-row-overlay": {
      default: null,
      [NOT_PANEL_ROW]: colorVars["--color-background-muted"],
    },
  },
  hover: {
    backgroundColor: {
      default: null,
      [ROW_HOVER]: {
        "@media (hover: hover)": colorVars["--color-overlay-hover"],
      },
    },
    "--table-row-overlay": {
      default: null,
      [ROW_HOVER]: {
        "@media (hover: hover)": colorVars["--color-overlay-hover"],
      },
    },
    transitionProperty: "background-color",
    transitionDuration: {
      default: durationVars["--duration-fast"],
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
  },
  stripedHover: {
    backgroundColor: {
      default: null,
      [NOT_PANEL_ROW]: colorVars["--color-background-muted"],
      [ROW_HOVER]: {
        "@media (hover: hover)": colorVars["--color-overlay-hover"],
      },
    },
    "--table-row-overlay": {
      default: null,
      [NOT_PANEL_ROW]: colorVars["--color-background-muted"],
      [ROW_HOVER]: {
        "@media (hover: hover)": colorVars["--color-overlay-hover"],
      },
    },
    transitionProperty: "background-color",
    transitionDuration: {
      default: durationVars["--duration-fast"],
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
  },
});

/** Astryx's `isInvalidDate` and `defaultCellRenderer`, `columnUtils.ts`. */
const defaultCell = (value: unknown): string => {
  if (value === null || value === undefined) return "";
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? "" : value.toISOString();
  }
  if (
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean" ||
    typeof value === "bigint"
  ) {
    return String(value);
  }
  return "";
};

/** Astryx's `resolveTableIdentity` without canonical identity. */
const rowKey = <T extends object>(
  item: T,
  index: number,
  idKey: TableProps<never, T>["idKey"],
): string =>
  idKey === undefined
    ? String(index)
    : typeof idKey === "function"
      ? String(idKey(item))
      : String(item[idKey]);

const fieldOf = (item: object, key: string): unknown =>
  (item as Readonly<Record<string, unknown>>)[key];

/** Astryx's `resolveSortKey`. */
const sortKeyOf = <T, M, R>(column: TableColumn<T, M, R>): string | undefined =>
  column.sortable === undefined || column.sortable === false
    ? undefined
    : column.sortable === true
      ? column.key
      : (column.sortable.sortKey ?? column.key);

/** Astryx's `getNextDirection`; `undefined` is unsorted. */
const nextDirection = (
  current: TableSortDirection | undefined,
  allowUnsortedState: boolean,
): TableSortDirection | undefined =>
  current === undefined
    ? "ascending"
    : current === "ascending"
      ? "descending"
      : allowUnsortedState
        ? undefined
        : "ascending";

const SORT_BUTTON = "data-table-sort";

const inPadding = (cell: HTMLElement, x: number, y: number) => {
  const box = cell.getBoundingClientRect();
  const style = getComputedStyle(cell);
  const px = (length: string) => Number(length.replace(/px$/u, "")) || 0;
  const edge = (side: "Top" | "Right" | "Bottom" | "Left") =>
    px(style[`padding${side}`]) + px(style[`border${side}Width`]);
  return (
    x < box.left + edge("Left") ||
    x > box.right - edge("Right") ||
    y < box.top + edge("Top") ||
    y > box.bottom - edge("Bottom")
  );
};

// Copied from Astryx 0.7.35 `hooks/useClickableContainer.ts`.
const INTERACTIVE_SELECTORS = [
  "button",
  "a",
  "input",
  "select",
  "textarea",
  "summary",
  '[contenteditable]:not([contenteditable="false"])',
  '[role="button"]',
  '[role="link"]',
  '[role="checkbox"]',
  '[role="radio"]',
  '[role="switch"]',
  '[role="tab"]',
  '[role="menuitem"]',
  '[role="menuitemcheckbox"]',
  '[role="menuitemradio"]',
  '[role="option"]',
  '[role="combobox"]',
  '[role="listbox"]',
  '[role="slider"]',
  '[role="spinbutton"]',
].join(",");

const belongsToControl = (target: Element, container: Element) => {
  for (
    let current: Element | null = target;
    current !== null && current !== container;
    current = current.parentElement
  ) {
    if (
      (current.matches(INTERACTIVE_SELECTORS) &&
        !current.matches('[aria-readonly="true"]')) ||
      (current instanceof HTMLLabelElement && current.control !== null)
    )
      return true;
  }
  return false;
};

const hasTextSelection = (container: Element) => {
  const selection = container.ownerDocument.getSelection();
  return (
    selection !== null &&
    !selection.isCollapsed &&
    container.contains(selection.anchorNode)
  );
};

/**
 * Ported from Astryx 0.7.35 `Table/plugins/sortable/useTableSortable.tsx`'s
 * cell press, through `hooks/useClickableContainer.ts`'s proxy: a click on a
 * sortable header cell outside its controls clicks the cell's Sort button,
 * Shift kept, so it sorts as the button does. A click in the cell's padding
 * counts only from a finger, whose target the padding grows.
 */
const SortCell = Mount.makeStream("TableSortCell", {}, (cell: HTMLElement) => {
  let pointerType = "";
  return Stream.mergeAll(
    [
      Stream.fromEventListener<PointerEvent>(cell, "pointerdown", {
        capture: true,
      }).pipe(
        Stream.tap((event) =>
          Effect.sync(() => {
            pointerType = event.pointerType;
          }),
        ),
      ),
      Stream.fromEventListener<MouseEvent>(cell, "click").pipe(
        Stream.tap((event) =>
          Effect.sync(() => {
            const pressedWith = pointerType;
            pointerType = "";
            const { target } = event;
            if (
              !(target instanceof Element) ||
              (target !== cell && belongsToControl(target, cell)) ||
              (target === cell &&
                pressedWith !== "touch" &&
                inPadding(cell, event.clientX, event.clientY)) ||
              hasTextSelection(cell)
            )
              return;
            cell.querySelector(`[${SORT_BUTTON}]`)?.dispatchEvent(
              new MouseEvent("click", {
                bubbles: true,
                cancelable: true,
                shiftKey: event.shiftKey,
                ctrlKey: event.ctrlKey,
                altKey: event.altKey,
                metaKey: event.metaKey,
              }),
            );
          }),
        ),
      ),
    ],
    { concurrency: "unbounded" },
  ).pipe(Stream.drain);
});

/**
 * The sort a press on `sortKey`'s heading asks for, Astryx's `handleClick`:
 * a plain press sorts by that column alone; an `additive` one, Shift with
 * multi-sort on, turns or drops the column in place, or adds it last.
 */
const nextSort = (
  sort: TableSortState,
  sortKey: string,
  allowUnsortedState: boolean,
  additive: boolean,
): TableSortState => {
  const index = sort.findIndex((entry) => entry.sortKey === sortKey);
  const direction = nextDirection(sort[index]?.direction, allowUnsortedState);
  if (!additive) return direction === undefined ? [] : [{ sortKey, direction }];
  if (index === -1) return [...sort, { sortKey, direction: "ascending" }];
  return direction === undefined
    ? sort.toSpliced(index, 1)
    : sort.with(index, { sortKey, direction });
};

// Copied from Astryx 0.7.35 `Table/plugins/sortable/useTableSortableState.tsx`.
const isMissingSortValue = (value: unknown): boolean =>
  value === null ||
  value === undefined ||
  (typeof value === "number" && Number.isNaN(value)) ||
  (value instanceof Date && Number.isNaN(value.getTime()));

const SORT_COLLATOR = new Intl.Collator(LOCALE, { numeric: true });

const defaultCompare = (a: object, b: object, sortKey: string): number => {
  const aValue = fieldOf(a, sortKey);
  const bValue = fieldOf(b, sortKey);
  const aMissing = isMissingSortValue(aValue);
  const bMissing = isMissingSortValue(bValue);
  if (aMissing || bMissing) return aMissing && bMissing ? 0 : aMissing ? 1 : -1;
  if (typeof aValue === "number" && typeof bValue === "number") {
    return aValue - bValue;
  }
  return SORT_COLLATOR.compare(defaultCell(aValue), defaultCell(bValue));
};

/**
 * `useTableSortableState`'s sort: a copy of `data` in `sort`'s order, each
 * entry breaking the ties of the ones before it. A key's comparator in
 * `comparators` orders ascending; without one, numbers compare as numbers,
 * other values as text with numeric collation, and missing values sort last.
 */
export const sortTableData = <T extends object>(
  data: readonly T[],
  sort: TableSortState,
  comparators: Readonly<Record<string, TableSortComparator<T>>> = {},
): readonly T[] =>
  sort.length === 0
    ? data
    : data.toSorted((a, b) => {
        for (const { sortKey, direction } of sort) {
          const compare = comparators[sortKey];
          const order =
            compare === undefined
              ? defaultCompare(a, b, sortKey)
              : compare(a, b);
          if (order !== 0) return direction === "ascending" ? order : -order;
        }
        return 0;
      });

/**
 * `useTableFilterState`'s `onFilterChange`: `filters` with `columnKey` set to
 * `value`, or without it when `value` is `null`.
 */
export const setTableFilter = (
  filters: TableFilterState,
  columnKey: string,
  value: TableFilterValue | null,
): TableFilterState => {
  if (value !== null) return { ...filters, [columnKey]: value };
  const { [columnKey]: _cleared, ...rest } = filters;
  return rest;
};

/** PowerSearch's `matchesFilter` for a filter's default operator. */
const matchesFilter = (
  field: unknown,
  filter: TableColumnFilter,
  value: TableFilterValue,
): boolean =>
  filter.type === "string"
    ? typeof field === "string" &&
      field.toLowerCase().includes(String(value).toLowerCase())
    : field === value;

/** Whether `value` is the kind `filter` takes, as `toSearchFilters` checks. */
const fitsFilter = (
  filter: TableColumnFilter,
  value: TableFilterValue,
): boolean =>
  filter.type === "integer" || filter.type === "float"
    ? typeof value === "number"
    : typeof value === "string";

/**
 * The rows of `data` every filter in `filters` matches, as
 * `toSearchFilters` and `applyFilters` give them: a column's filter reads
 * the field at its `key`, and a value of the wrong kind is ignored.
 */
export const filterTableData = <T extends object, M, R = never>(
  data: readonly T[],
  filters: TableFilterState,
  columns: readonly TableColumn<T, M, R>[],
): readonly T[] => {
  const active = columns.flatMap((column) => {
    const value = filters[column.key];
    return column.filter === undefined ||
      value === undefined ||
      !fitsFilter(column.filter, value)
      ? []
      : [{ key: column.key, filter: column.filter, value }];
  });
  return active.length === 0
    ? data
    : data.filter((item) =>
        active.every(({ key, filter, value }) =>
          matchesFilter(fieldOf(item, key), filter, value),
        ),
      );
};

const TableFilterMessage = UiSchema.TaggedEnum({
  RequestedOpenFilter: {},
  RequestedCloseFilter: {},
  DraftedFilter: { value: Schema.NullOr(TableFilterValue) },
  AppliedFilter: {},
  ResetFilter: {},
});

const TableFilterEvents = UiSchema.TaggedEnum({
  Changed: { value: Schema.NullOr(TableFilterValue) },
});

/**
 * Astryx's `PopoverFilterTrigger`: the funnel that opens a popover with the
 * column's control, Reset and Apply. The control edits a draft, seeded from
 * the column's value as the popover opens; Apply sends the draft and Reset
 * clears the filter, each closing the popover.
 */
const FilterPopover = Html.component({
  name: "AstryxTableFilter",
  props: Schema.Struct({
    header: Schema.String,
    filter: TableColumnFilter,
    value: Schema.optional(TableFilterValue),
  }),
  model: Schema.Struct({
    open: Schema.Boolean,
    draft: Schema.NullOr(TableFilterValue),
  }),
  message: TableFilterMessage,
  events: TableFilterEvents,
  restore: false,
}).make({
  init: () => ({ open: false, draft: null }),
  update: {
    RequestedOpenFilter: ($) =>
      $.set({ open: true, draft: $.props.value ?? null }),
    RequestedCloseFilter: ($) => $.evolve({ open: false }),
    DraftedFilter: ($, { value }) => $.evolve({ draft: () => value }),
    AppliedFilter: ($) =>
      $.evolve({ open: false }).emit(
        TableFilterEvents.Changed({ value: $.model.draft }),
      ),
    ResetFilter: ($) =>
      $.evolve({ open: false }).emit(
        TableFilterEvents.Changed({ value: null }),
      ),
  },
  view: (h, model) => {
    const { header, filter, value } = h.props;
    const label = `Filter ${header}`;
    const draft = model.draft;
    const drafted = (next: TableFilterValue | null) =>
      TableFilterMessage.DraftedFilter({ value: next });
    const control =
      filter.type === "string"
        ? TextInput(h, {
            label,
            isLabelHidden: true,
            placeholder: label,
            props: { value: typeof draft === "string" ? draft : "" },
            onUpdate: ({ value: text }) => drafted(text === "" ? null : text),
          })
        : filter.type === "enum"
          ? Selector(h, {
              label,
              isLabelHidden: true,
              props: {
                items: filter.values,
                value: typeof draft === "string" ? draft : null,
                placeholder: "All",
              },
              onEmit: {
                Picked: ({ value: picked }) =>
                  drafted(typeof picked === "string" ? picked : null),
              },
            })
          : NumberInput(h, {
              label,
              isLabelHidden: true,
              placeholder: label,
              props: {
                value: typeof draft === "number" ? draft : null,
                min: filter.minValue,
                max: filter.maxValue,
                step: filter.type === "integer" ? 1 : undefined,
              },
              onEmit: {
                Updated: ({ value: number }) => drafted(number),
                Committed: () => undefined,
              },
            });
    return withStyleX(elementOf(h, "div"), filterStyles.afterPopover).children(
      Popover(h, {
        label,
        props: { open: model.open },
        onEmit: {
          RequestedOpen: () => TableFilterMessage.RequestedOpenFilter(),
          RequestedClose: () => TableFilterMessage.RequestedCloseFilter(),
          Settled: () => undefined,
        },
        content: withStyleX(
          elementOf(h, "div"),
          filterStyles.popoverContent,
        ).children(
          control,
          withStyleX(elementOf(h, "div"), filterStyles.popoverActions).children(
            Button(h, {
              label: "Reset",
              variant: "ghost",
              size: "sm",
              onPress: TableFilterMessage.ResetFilter(),
            }),
            withStyleX(elementOf(h, "div"), filterStyles.popoverActionsSpacer),
            Button(h, {
              label: "Apply",
              variant: "primary",
              size: "sm",
              onPress: TableFilterMessage.AppliedFilter(),
            }),
          ),
        ),
        view: (popover) =>
          IconButton(h, {
            label,
            variant: "ghost",
            size: "sm",
            icon: Icon(h, {
              icon: "funnel",
              color: value === undefined ? "secondary" : "accent",
              size: "sm",
            }),
            xstyle: [
              headerControlStyles.tiny,
              value === undefined && filterStyles.triggerInactive,
            ],
            element: popover.trigger({ element: elementOf(h, "button") }),
          }),
      }),
    );
  },
});

/**
 * A table of `data` with Astryx's look. Returns the scroll region's builder,
 * the table already drawn inside it. Its requirement is the services its
 * headers, cells and `emptyState` need; TypeScript infers one service from
 * them, so views that need different ones name them all as `R`.
 */
export const Table = <M, T extends object, R = never>(
  h: Html.H<M>,
  props: TableProps<M, T, R>,
) => {
  const keyed = (name: string) =>
    props.key === undefined ? name : `${props.key}-${name}`;
  const density = props.density ?? "balanced";
  const dividers = props.dividers ?? "rows";
  const isStriped = props.isStriped === true;
  const hasHover = props.hasHover === true;
  const verticalAlign = props.verticalAlign ?? "middle";
  const truncates = props.textOverflow === "truncate";
  const data = props.data;
  const dataColumns: readonly TableColumn<T, M, R>[] =
    props.columns ??
    (data === undefined
      ? []
      : generateColumns([...data] as Record<string, unknown>[]).map(
          ({ key, width }) => ({ key, header: capitalize(key), width }),
        ));
  const onSelectionChange = props.onSelectionChange;
  const selectedKeys = new Set(props.selectedKeys);
  const hasRowHighlight = props.hasRowHighlight !== false;
  const isSelectable = props.getIsItemSelectable ?? (() => true);
  const isEnabled = props.getIsItemEnabled ?? (() => true);
  const rows = (data ?? []).map((item, index) => ({
    item,
    key: rowKey(item, index, props.idKey),
  }));
  // `useTableSelectionState`: select-all acts on the rows that are
  // selectable and enabled, and leaves every other key as it is.
  const actionableKeys = rows
    .filter(({ item }) => isSelectable(item) && isEnabled(item))
    .map(({ key }) => key);
  const selectedActionable = actionableKeys.filter((key) =>
    selectedKeys.has(key),
  ).length;
  const isAllSelected =
    actionableKeys.length > 0 && selectedActionable === actionableKeys.length;
  const isIndeterminate =
    selectedActionable > 0 && selectedActionable < actionableKeys.length;
  const selectionColumn = (
    send: (selectedKeys: readonly string[]) => M,
  ): TableColumn<T, M> => ({
    key: SELECTION_COLUMN_KEY,
    width: pixel(36),
    header: withStyleX(elementOf(h, "div"), selectionStyles.center).children(
      CheckboxInput(h, {
        key: keyed(SELECTION_COLUMN_KEY),
        label: "Select all rows",
        isLabelHidden: true,
        size: "sm",
        props: { checked: isAllSelected, indeterminate: isIndeterminate },
        onEmit: {
          Toggled: () => {
            const actionable = new Set(actionableKeys);
            const kept = [...selectedKeys].filter(
              (key) => !actionable.has(key),
            );
            return send(isAllSelected ? kept : [...kept, ...actionableKeys]);
          },
        },
      }),
    ),
  });
  const selectionCell = (
    item: T,
    key: string,
    send: (selectedKeys: readonly string[]) => M,
  ) => {
    if (!isSelectable(item)) return null;
    const isSelected = selectedKeys.has(key);
    const label = props.getRowLabel?.(item);
    return withStyleX(elementOf(h, "div"), selectionStyles.center).children(
      CheckboxInput(h, {
        key: keyed(`${SELECTION_COLUMN_KEY}-${key}`),
        label: label === undefined ? "Select row" : `Select ${label}`,
        isLabelHidden: true,
        size: "sm",
        props: { checked: isSelected, disabled: !isEnabled(item) },
        onEmit: {
          Toggled: () =>
            send(
              isSelected
                ? [...selectedKeys].filter((selected) => selected !== key)
                : [...selectedKeys, key],
            ),
        },
      }),
    );
  };
  const columns: readonly TableColumn<T, M, R>[] =
    onSelectionChange === undefined
      ? dataColumns
      : [selectionColumn(onSelectionChange), ...dataColumns];
  const widths = resolveColumnWidths(
    columns.map(({ key, width }) =>
      width === undefined ? { key } : { key, width },
    ),
  );
  const rowDividers = dividers === "rows" || dividers === "grid";
  const columnDividers = dividers === "columns" || dividers === "grid";
  const numbersRows =
    props.rowIndexStart !== undefined || props.rowCount !== undefined;
  const firstRowIndex = props.rowIndexStart ?? 1;

  const row = (parity: "odd" | "even" | undefined, isSelected = false) =>
    withStyleX(
      withThemeProps(elementOf(h, "tr"), "table-row", {
        parity,
        striped: isStriped && parity !== undefined ? "striped" : undefined,
        selected: isSelected ? "selected" : undefined,
      }),
      [
        tableRowMarker,
        rowStyles.openRowDivider,
        parity !== undefined &&
          (isStriped && hasHover
            ? rowStyles.stripedHover
            : isStriped
              ? rowStyles.striped
              : hasHover && rowStyles.hover),
      ],
      isSelected && hasRowHighlight
        ? {
            backgroundColor: SELECTED_WASH,
            "--table-row-overlay": SELECTED_WASH,
          }
        : {},
    ).attr("aria-selected", isSelected ? "true" : undefined);

  const sort = props.sort ?? [];
  const onSortChange = props.onSortChange;
  const allowUnsortedState = props.allowUnsortedState ?? true;
  const isMultiSortEnabled = props.isMultiSortEnabled === true;
  const showsRank = isMultiSortEnabled && sort.length > 1;
  const filters = props.filters ?? {};
  const onFilterChange = props.onFilterChange;

  const filterTrigger = (column: TableColumn<T, M, R>) =>
    column.filter === undefined || onFilterChange === undefined
      ? undefined
      : FilterPopover(h, {
          key: keyed(column.key),
          props: {
            header:
              typeof column.header === "string" ? column.header : column.key,
            filter: column.filter,
            value: filters[column.key],
          },
          onEmit: {
            Changed: ({ value }) => onFilterChange(column.key, value),
          },
        });

  const sortRow = (
    column: TableColumn<T, M, R>,
    sortKey: string,
    labelId: string,
    content: View.Input<M, R>,
    send: (sort: TableSortState) => M,
  ) => {
    const labelDirection = cutTextDirection(content);
    const index = sort.findIndex((entry) => entry.sortKey === sortKey);
    const direction = sort[index]?.direction;
    const rank = showsRank && index !== -1 ? index + 1 : undefined;
    const actionId = h.id("table-sort-action", keyed(sortKey));
    const priorityId = h.id("table-sort-priority", keyed(sortKey));
    const next = nextDirection(direction, allowUnsortedState);
    return withStyleX(elementOf(h, "div"), [
      sortStyles.row,
      column.align === "end"
        ? sortStyles.rowAlignEnd
        : column.align === "center" && sortStyles.rowAlignCenter,
    ]).children(
      h.span
        .attr("id", actionId)
        .attr("hidden", "")
        .children(
          next === "ascending"
            ? "Sort ascending"
            : next === "descending"
              ? "Sort descending"
              : "Clear sort",
        ),
      rank !== undefined &&
        h.span
          .attr("id", priorityId)
          .attr("hidden", "")
          .children(`Priority ${String(rank)} of ${String(sort.length)}`),
      withStyleX(elementOf(h, "span"), [
        sortStyles.label,
        labelDirection !== undefined && truncatedTextStyles.pageAlign,
      ])
        .attr("id", labelId)
        .attr("dir", labelDirection)
        .children(content),
      column.headerEnd !== undefined &&
        withStyleX(elementOf(h, "span"), headerEndStyles.end).children(
          column.headerEnd,
        ),
      IconButton(h, {
        label: "",
        variant: "ghost",
        size: "sm",
        icon: Icon(h, {
          icon:
            direction === "ascending"
              ? "arrowUp"
              : direction === "descending"
                ? "arrowDown"
                : "arrowsUpDown",
          color: direction === undefined ? "secondary" : "accent",
          size: "sm",
        }),
        xstyle: [
          headerControlStyles.tiny,
          sortStyles.button,
          direction === undefined && sortStyles.buttonUnsorted,
        ],
        element: KitButton.Button(h, {
          element: elementOf(h, "button"),
        }).on("click", ({ shift }) =>
          send(
            nextSort(
              sort,
              sortKey,
              allowUnsortedState,
              shift && isMultiSortEnabled,
            ),
          ),
        ),
      })
        .key("sort")
        .attr(SORT_BUTTON, "")
        .attr("aria-labelledby", labelId)
        .attr(
          "aria-describedby",
          rank === undefined ? actionId : `${actionId} ${priorityId}`,
        ),
      rank !== undefined &&
        withStyleX(elementOf(h, "span"), sortStyles.rank)
          .attr("aria-hidden", "true")
          .children(String(rank)),
    );
  };

  const headerCell = (column: TableColumn<T, M, R>) => {
    const heading = column.header ?? column.key;
    const width = widths.columns.get(column.key)?.style ?? {};
    const sortKey = onSortChange === undefined ? undefined : sortKeyOf(column);
    const sortDirection =
      sortKey === undefined
        ? undefined
        : sort.find((entry) => entry.sortKey === sortKey)?.direction;
    const labelId = h.id("table-sort-label", keyed(column.key));
    const content =
      sortKey === undefined || onSortChange === undefined
        ? column.headerEnd === undefined
          ? heading
          : withStyleX(elementOf(h, "div"), labelRowStyles.row).children(
              withStyleX(elementOf(h, "span"), labelRowStyles.label).children(
                heading,
              ),
              withStyleX(elementOf(h, "span"), headerEndStyles.end).children(
                column.headerEnd,
              ),
            )
        : sortRow(column, sortKey, labelId, heading, onSortChange);
    const after = filterTrigger(column);
    const labelDirection =
      after === undefined ? undefined : cutTextDirection(content);
    const direction =
      truncates && after === undefined ? cutTextDirection(content) : undefined;
    const label =
      after === undefined
        ? direction === undefined
          ? content
          : withStyleX(elementOf(h, "span"), [
              cutHeadingStyles.label,
              truncatedTextStyles.pageAlign,
            ])
              .attr("dir", direction)
              .children(content)
        : withStyleX(elementOf(h, "div"), labelRowStyles.row).children(
            withStyleX(elementOf(h, "span"), [
              labelRowStyles.label,
              labelDirection !== undefined && truncatedTextStyles.pageAlign,
            ])
              .attr("dir", labelDirection)
              .children(content),
            after,
          );
    const cell = withStyleX(
      withThemeProps(elementOf(h, "th"), "table-header-cell", { density }),
      [
        headerStyles.cell,
        headerDensityStyles[density],
        headerStyles.divider,
        truncates ? overflowStyles.cell : headerOverflowStyles.cell,
        containerEdgeStyles[density],
        columnDividers && dividerColumnStyles.cell,
        sortKey !== undefined && sortStyles.cell,
        after !== undefined && filterStyles.headerCellUnclipped,
      ],
      {
        width: width.width === undefined ? undefined : String(width.width),
        minWidth:
          width.minWidth === undefined ? undefined : String(width.minWidth),
        textAlign: column.align,
      },
    )
      .attr("data-column-key", column.key)
      .attr("scope", "col")
      .attr("aria-sort", sortDirection)
      .attr("aria-labelledby", sortKey === undefined ? undefined : labelId)
      .attr(
        "title",
        !truncates && typeof content === "string" && content.length > 0
          ? content
          : undefined,
      )
      .children(
        sortKey === undefined
          ? label
          : withStyleX(elementOf(h, "div"), menuTriggerStyles.trigger).children(
              label,
            ),
      );
    return sortKey === undefined ? cell : cell.onMount(SortCell());
  };

  const bodyCell = (item: T, key: string, column: TableColumn<T, M, R>) => {
    const raw =
      column.key === SELECTION_COLUMN_KEY && onSelectionChange !== undefined
        ? selectionCell(item, key, onSelectionChange)
        : column.renderCell === undefined
          ? defaultCell(fieldOf(item, column.key))
          : column.renderCell(item);
    return withStyleX(
      withThemeProps(elementOf(h, "td"), "table-cell", { density }),
      [
        cellDensityStyles[density],
        truncates ? overflowStyles.cell : wrapStyles.cell,
        containerEdgeStyles[density],
        verticalAlignStyles[verticalAlign],
        rowDividers && dividerRowStyles.cell,
        columnDividers && dividerColumnStyles.cell,
      ],
      { textAlign: column.align },
    ).children(
      column.renderCell === undefined &&
        truncates &&
        typeof raw === "string" &&
        raw.length > 0
        ? Text(h, { type: "body", maxLines: 1 }).children(raw)
        : raw,
    );
  };

  const empty =
    props.emptyState ?? EmptyState(h, { title: "No data", isCompact: true });
  const body =
    rows.length > 0
      ? rows.map(({ item, key }, index) =>
          row(
            index % 2 === 0 ? "odd" : "even",
            onSelectionChange !== undefined && selectedKeys.has(key),
          )
            .key(key)
            .attr(
              "aria-rowindex",
              numbersRows ? String(firstRowIndex + index) : undefined,
            )
            .children(
              columns.map((column) => {
                const cell = bodyCell(item, key, column);
                return column.key === SELECTION_COLUMN_KEY
                  ? cell.key(column.key)
                  : cell;
              }),
            ),
        )
      : data !== undefined && props.emptyState !== false
        ? [
            h.tr.children(
              h.td.attr("colspan", String(columns.length)).children(empty),
            ),
          ]
        : [];

  const table = withStyleX(
    withThemeProps(elementOf(h, "table"), "table", {}),
    [tableStyles.table, tableStyles.base, props.xstyle],
    {
      minWidth:
        widths.tableMinWidth > 0 ? `${String(widths.tableMinWidth)}px` : "",
    },
  )
    .attr(
      "aria-rowcount",
      numbersRows ? String(props.rowCount ?? -1) : undefined,
    )
    .attr("aria-label", props["aria-label"])
    .attr("aria-labelledby", props["aria-labelledby"])
    .children(
      columns.length > 0 &&
        withThemeProps(elementOf(h, "thead"), "table-header", {}).children(
          row(undefined).children(columns.map(headerCell)),
        ),
      withThemeProps(elementOf(h, "tbody"), "table-body", {}).children(body),
    );

  const labelledBy = props["aria-labelledby"];
  return withStyleX(
    withThemeProps(elementOf(h, "div"), "table-scroll-wrapper", {}),
    [
      scrollWrapperStyles.base,
      scrollWrapperStyles.containerBleed,
      focusOutlineStyles.focusVisible,
      scrollWrapperStyles.focusRingInset,
      scrollEdgeFade,
    ],
    { overscrollBehaviorX: "auto" },
  )
    .attr("role", "group")
    .attr(
      "aria-label",
      labelledBy === undefined ? (props["aria-label"] ?? "Table") : undefined,
    )
    .attr("aria-labelledby", labelledBy)
    .attr("data-container-corner", "")
    .attr("data-scroll-axis", "inline")
    .children(
      h.div
        .attr("data-scroll-content", "")
        .style({ overflow: "visible" })
        .children(table),
    );
};
