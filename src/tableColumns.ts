// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * A `Table`'s columns: what a caller writes for one, and the width and pinned
 * place each gets. The header, the table's minimum width and the pinned
 * offsets read the same widths, so a resized column moves the ones pinned
 * beside it.
 */

import {
  type ColumnWidth,
  DEFAULT_MIN_COLUMN_WIDTH,
  pixel,
  resolveColumnWidths,
} from "@astryxdesign/core/Table/utils";
import type * as View from "effect/ui/View";

import type { TableColumnFilter } from "./tableFilter.ts";
import type { TableContextAction } from "./tableMenu.ts";
import type { TableSortableColumnConfig } from "./tableSort.ts";

export type TableColumnAlign = "start" | "center" | "end";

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
   * its `sortKey`. Takes effect with the table's `sortable`.
   */
  readonly sortable?: boolean | TableSortableColumnConfig | undefined;
  /**
   * The heading gets a filter control for the field at `key`. Takes effect
   * with the table's `filtering`.
   */
  readonly filter?: TableColumnFilter | undefined;
  /** Actions of the heading's context menu, after the sort's own. */
  readonly contextMenuActions?: readonly TableContextAction<M>[] | undefined;
  /** `false` keeps the column's width with the table's `columnResize`. */
  readonly resizable?: boolean | undefined;
}

/** Astryx's `useTableColumnSettings`: which columns show, and their order. */
export interface TableColumnSettings {
  /** The keys of the columns to show, in order; `toggleKey` turns one. */
  readonly activeColumnKeys: readonly string[];
}

/** Astryx's `isInvalidDate` and `defaultCellRenderer`, `columnUtils.ts`. */
export const defaultCell = (value: unknown): string => {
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

export const fieldOf = (item: object, key: string): unknown =>
  (item as Readonly<Record<string, unknown>>)[key];

/** The columns to pin, by key. */
export interface TableStickyColumns {
  /** Pins every column up to the last of these to the start edge. */
  readonly startKeys?: readonly string[] | undefined;
  /** Pins every column from the first of these on to the end edge. */
  readonly endKeys?: readonly string[] | undefined;
}

export interface TableColumnPin {
  readonly side: "start" | "end";
  /** How far from that edge it sticks. */
  readonly offset: string;
  /** Whether it is the pinned column next to the ones that scroll. */
  readonly isEdge: boolean;
}

export interface TableColumnPlace {
  /** Its place among all columns, mounted or not. */
  readonly index: number;
  readonly width: string | undefined;
  readonly minWidth: string;
  /** Its width in pixels while the table is at its minimum width. */
  readonly floor: number;
  readonly pin: TableColumnPin | undefined;
}

export interface TableColumnLayout {
  readonly places: ReadonlyMap<string, TableColumnPlace>;
  readonly minWidth: string;
  /** How many columns are pinned to the start edge, then to the end edge. */
  readonly pinned: readonly [start: number, end: number];
}

export const columnWidthVariable = (index: number) =>
  `--_table-column-${String(index)}`;

const DEFAULT_FLEXIBLE_COLUMN_MIN_WIDTH = 60;

/** The narrowest a column gets, Astryx's `resolveColumnMinWidth`. */
export const minimumWidth = (width: ColumnWidth | undefined): number =>
  width === undefined
    ? DEFAULT_FLEXIBLE_COLUMN_MIN_WIDTH
    : width.type === "pixel"
      ? width.value
      : (width.minWidth ?? DEFAULT_MIN_COLUMN_WIDTH);

const sum = (lengths: readonly string[]) =>
  lengths.length === 0
    ? "0px"
    : lengths.length === 1
      ? lengths.join("")
      : `calc(${lengths.join(" + ")})`;

interface SizedColumn {
  readonly key: string;
  readonly width?: ColumnWidth | undefined;
}

/**
 * The columns with the widths a user gave them. The last one flexes when no
 * other does: a table as wide as its box would stretch every column instead.
 */
const resizedColumns = (
  columns: readonly SizedColumn[],
  resized: Readonly<Record<string, number>>,
): readonly SizedColumn[] => {
  const given = columns.map(({ key, width }) => {
    const pixels = resized[key];
    return { key, width: pixels === undefined ? width : pixel(pixels) };
  });
  const last = given.at(-1);
  return last?.width?.type === "pixel" &&
    Object.keys(resized).length > 0 &&
    given.every(({ width }) => width?.type === "pixel")
    ? [
        ...given.slice(0, -1),
        {
          key: last.key,
          width: { type: "proportional", value: 1, minWidth: last.width.value },
        },
      ]
    : given;
};

/**
 * Lays out `columns` in order. `resized` holds the widths a user gave, in
 * pixels, and gives each column a variable that a drag can set live. With
 * `isWindowed`, some columns are not in the page, so each gets the width it
 * has while the table overflows.
 */
export const layOutColumns = (
  columns: readonly SizedColumn[],
  options: {
    readonly sticky?: TableStickyColumns | undefined;
    readonly resized?: Readonly<Record<string, number>> | undefined;
    readonly isWindowed?: boolean | undefined;
  } = {},
): TableColumnLayout => {
  const { sticky, resized, isWindowed = false } = options;
  const sized =
    resized === undefined ? columns : resizedColumns(columns, resized);
  const widths = resolveColumnWidths(
    sized.map(({ key, width }) =>
      width === undefined ? { key } : { key, width },
    ),
  );
  const isFlexible = (width: ColumnWidth | undefined) =>
    width?.type !== "pixel";
  const share = (width: ColumnWidth | undefined) =>
    width === undefined || width.type === "pixel" ? 1 : width.value;
  const fixed = sized.reduce(
    (total, { width }) => total + (width?.type === "pixel" ? width.value : 0),
    0,
  );
  const shares = sized.reduce(
    (total, { width }) => total + (isFlexible(width) ? share(width) : 0),
    0,
  );
  const floors = sized.map(({ width }) =>
    width?.type === "pixel"
      ? width.value
      : ((widths.tableMinWidth - fixed) * share(width)) / shares,
  );
  const live = (index: number, length: string) =>
    resized === undefined
      ? length
      : `var(${columnWidthVariable(index)}, ${length})`;
  const sizes = sized.map(({ key }, index) => {
    const style = widths.columns.get(key)?.style;
    const floor = floors[index] ?? 0;
    const pixels = `${String(floor)}px`;
    return {
      index,
      floor,
      pixels: live(index, pixels),
      width: isWindowed
        ? live(index, pixels)
        : style?.width === undefined
          ? undefined
          : live(index, String(style.width)),
      minWidth: live(index, String(style?.minWidth ?? "0px")),
    };
  });
  const keys = columns.map(({ key }) => key);
  const startEnd = Math.max(
    -1,
    ...(sticky?.startKeys ?? []).map((key) => keys.indexOf(key)),
  );
  const endKeys = new Set(sticky?.endKeys);
  const firstEnd = keys.findIndex(
    (key, index) => index > startEnd && endKeys.has(key),
  );
  const endStart = firstEnd === -1 ? columns.length : firstEnd;
  const lengths = sizes.map(({ pixels }) => pixels);
  const pinOf = (index: number): TableColumnPin | undefined =>
    index <= startEnd
      ? {
          side: "start",
          offset: sum(lengths.slice(0, index)),
          isEdge: index === startEnd,
        }
      : index >= endStart
        ? {
            side: "end",
            offset: sum(lengths.slice(index + 1)),
            isEdge: index === endStart,
          }
        : undefined;
  return {
    places: new Map(
      sizes.map(({ index, floor, width, minWidth }) => [
        keys[index] ?? "",
        { index, floor, width, minWidth, pin: pinOf(index) },
      ]),
    ),
    minWidth:
      resized === undefined
        ? `${String(widths.tableMinWidth)}px`
        : sum(lengths),
    pinned: [startEnd + 1, columns.length - endStart],
  };
};

const OVERSCAN = 2;

/**
 * Which columns to mount for a scroll box of `width` at `scrolled`: the pinned
 * ones, the ones in view between them with two more on each side, and the
 * `focused` one. A box as wide as the table gets them all.
 */
export const mountedColumns = (
  columns: {
    readonly keys: readonly string[];
    readonly floors: readonly number[];
    readonly pinned: readonly [start: number, end: number];
  },
  view: { readonly scrolled: number; readonly width: number },
  focused: string | null,
): readonly number[] => {
  const { keys, floors, pinned } = columns;
  const starts = [0];
  for (const floor of floors) starts.push((starts.at(-1) ?? 0) + floor);
  const startOf = (index: number) => starts[index] ?? 0;
  const total = startOf(floors.length);
  const from = pinned[0];
  const to = keys.length - pinned[1];
  const viewStart = view.scrolled + startOf(from);
  const viewEnd = view.scrolled + view.width - (total - startOf(to));
  const inView = floors.flatMap((_, index) =>
    index >= from &&
    index < to &&
    startOf(index) < viewEnd &&
    startOf(index + 1) > viewStart
      ? [index]
      : [],
  );
  const first = (inView[0] ?? from) - OVERSCAN;
  const last = (inView.at(-1) ?? from) + OVERSCAN;
  return keys.flatMap((key, index) =>
    view.width >= total ||
    index < from ||
    index >= to ||
    (index >= first && index <= last) ||
    key === focused
      ? [index]
      : [],
  );
};

/** The room of the columns left out before the next mounted one. */
export interface TableColumnGap {
  readonly _tag: "Gap";
  readonly key: string;
  readonly width: string;
}

export type TableColumnSpan<C> =
  | { readonly _tag: "Column"; readonly column: C; readonly index: number }
  | TableColumnGap;

export const columnSpans = <C>(
  columns: readonly C[],
  mounted: readonly number[],
  floors: readonly number[],
): readonly TableColumnSpan<C>[] => {
  const spans: TableColumnSpan<C>[] = [];
  let next = 0;
  const leaveOut = (to: number) => {
    const room = floors.slice(next, to).reduce((sum, floor) => sum + floor, 0);
    if (to > next)
      spans.push({
        _tag: "Gap",
        key: `__gap-${String(to)}`,
        width: `${String(room)}px`,
      });
  };
  for (const index of mounted) {
    const column = columns[index];
    if (column === undefined) continue;
    leaveOut(index);
    spans.push({ _tag: "Column", column, index });
    next = index + 1;
  }
  leaveOut(columns.length);
  return spans;
};
