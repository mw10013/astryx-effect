// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * A `Table`'s columns: what a caller writes for one, and the width and pinned
 * place each gets. The header, the table's minimum width and the pinned
 * offsets read the same widths, so a resized column moves the ones pinned
 * beside it.
 */

import {
  type ColumnWidth,
  pixel,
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
   * its `sortKey`. Takes effect with the table's `onSortChange`.
   */
  readonly sortable?: boolean | TableSortableColumnConfig | undefined;
  /**
   * The heading gets a filter control for the field at `key`. Takes effect
   * with the table's `onFilterChange`.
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

export const columnWidthVariable = (index: number) =>
  `--_table-column-${String(index)}`;

const sum = (lengths: readonly string[]) =>
  lengths.length === 0
    ? "0px"
    : lengths.length === 1
      ? lengths.join("")
      : `calc(${lengths.join(" + ")})`;

/**
 * Lays out `columns` in order. `resized` holds the widths a user gave, in
 * pixels, and gives each column a variable that a drag can set live.
 */
export const layOutColumns = (
  columns: readonly {
    readonly key: string;
    readonly width?: ColumnWidth | undefined;
  }[],
  options: {
    readonly sticky?: TableStickyColumns | undefined;
    readonly resized?: Readonly<Record<string, number>> | undefined;
  } = {},
): TableColumnLayout => {
  const { sticky, resized } = options;
  const widths = resolveColumnWidths(
    columns.map(({ key, width }) => {
      const pixels = resized?.[key];
      const own = pixels === undefined ? width : pixel(pixels);
      return own === undefined ? { key } : { key, width: own };
    }),
  );
  const live = (index: number, length: string) =>
    resized === undefined
      ? length
      : `var(${columnWidthVariable(index)}, ${length})`;
  const sizes = columns.map(({ key }, index) => {
    const style = widths.columns.get(key)?.style;
    return {
      width:
        style?.width === undefined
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
  const floors = sizes.map(({ minWidth }) => minWidth);
  const pinOf = (index: number): TableColumnPin | undefined =>
    index <= startEnd
      ? {
          side: "start",
          offset: sum(floors.slice(0, index)),
          isEdge: index === startEnd,
        }
      : index >= endStart
        ? {
            side: "end",
            offset: sum(floors.slice(index + 1)),
            isEdge: index === endStart,
          }
        : undefined;
  return {
    places: new Map(
      sizes.map((size, index) => [
        keys[index] ?? "",
        { ...size, pin: pinOf(index) },
      ]),
    ),
    minWidth:
      resized === undefined ? `${String(widths.tableMinWidth)}px` : sum(floors),
  };
};
