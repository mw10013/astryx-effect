// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * A `Table`'s columns: what a caller writes for one, and the width and pinned
 * place each gets. The header, the table's minimum width and the pinned
 * offsets read the same widths, so a resized column moves the ones pinned
 * beside it.
 */

import {
  type ColumnWidth,
  resolveColumnWidths,
} from "@astryxdesign/core/Table/utils";
import type * as View from "effect/ui/View";

import type { TableColumnFilter } from "./tableFilter.ts";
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
  readonly width: string | undefined;
  readonly minWidth: string;
  readonly pin: TableColumnPin | undefined;
}

export interface TableColumnLayout {
  readonly places: ReadonlyMap<string, TableColumnPlace>;
  readonly minWidth: string;
}

/**
 * Lays out `columns` in order. A pinned column sticks where the ones before it
 * end while the table overflows; Astryx adds up their minimum widths, which a
 * proportional column can be wider than, so its columns can overlap.
 */
export const layOutColumns = (
  columns: readonly {
    readonly key: string;
    readonly width?: ColumnWidth | undefined;
  }[],
  sticky?: TableStickyColumns,
): TableColumnLayout => {
  const widths = resolveColumnWidths(
    columns.map(({ key, width }) =>
      width === undefined ? { key } : { key, width },
    ),
  );
  const fixedOf = (width: ColumnWidth | undefined) =>
    width?.type === "pixel" ? width.value : 0;
  const shareOf = (width: ColumnWidth | undefined) =>
    width === undefined ? 1 : width.type === "pixel" ? 0 : width.value;
  const total = (sizeOf: (width: ColumnWidth | undefined) => number) =>
    columns.reduce((sum, { width }) => sum + sizeOf(width), 0);
  const free = widths.tableMinWidth - total(fixedOf);
  const shares = total(shareOf);
  const floors = columns.map(
    ({ width }) =>
      fixedOf(width) + (shares === 0 ? 0 : (free * shareOf(width)) / shares),
  );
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
  const lengthOf = (between: readonly number[]) =>
    `${String(between.reduce((sum, floor) => sum + floor, 0))}px`;
  const pinOf = (index: number): TableColumnPin | undefined =>
    index <= startEnd
      ? {
          side: "start",
          offset: lengthOf(floors.slice(0, index)),
          isEdge: index === startEnd,
        }
      : index >= endStart
        ? {
            side: "end",
            offset: lengthOf(floors.slice(index + 1)),
            isEdge: index === endStart,
          }
        : undefined;
  return {
    places: new Map(
      keys.map((key, index) => {
        const style = widths.columns.get(key)?.style;
        return [
          key,
          {
            width: style?.width === undefined ? undefined : String(style.width),
            minWidth: String(style?.minWidth ?? "0px"),
            pin: pinOf(index),
          },
        ];
      }),
    ),
    minWidth: `${String(widths.tableMinWidth)}px`,
  };
};
