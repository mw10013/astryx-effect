// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * A `Table`'s sorting, after Astryx 0.7.35
 * `Table/plugins/sortable/useTableSortable.tsx`: the heading's control, the
 * sort its press asks for, and the order that sort gives rows.
 */

import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";
import type * as Html from "effect/ui/html/Html";
import * as KitButton from "effect/ui/kit/Button";
import * as Mount from "effect/ui/Mount";

import { Icon } from "./Icon.ts";
import { IconButton } from "./IconButton.ts";
import { elementOf, withStyleX } from "./internal.ts";
import { LOCALE } from "./locale.ts";
import { defaultCell, fieldOf, type TableColumn } from "./tableColumns.ts";
import type { TableContextAction } from "./tableMenu.ts";
import { belongsToControl, hasTextSelection } from "./tablePress.ts";
import {
  headerControlStyles,
  headerEndStyles,
  sortStyles,
} from "./tableStyles.ts";
import { cutTextDirection, truncatedTextStyles } from "./textDirection.ts";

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

/** The table's sort, Astryx's `useTableSortable` config. */
export interface TableSortable<M> {
  /** The current sort, which the sortable headings show. */
  readonly sort: TableSortState;
  /** The message a sortable heading's press sends, from the next sort. */
  readonly onSortChange: (sort: TableSortState) => M;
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
}

/** Astryx's `resolveSortKey`. */
export const sortKeyOf = <T, M, R>(
  column: TableColumn<T, M, R>,
): string | undefined =>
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

/**
 * Ported from Astryx 0.7.35 `Table/plugins/sortable/useTableSortable.tsx`'s
 * cell press, through `hooks/useClickableContainer.ts`'s proxy.
 */
export const SortCell = Mount.makeStream(
  "TableSortCell",
  {},
  (cell: HTMLElement) => {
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
  },
);

/** Astryx's `handleClick`. */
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

/** Sorts each level of nested `data` on its own, children under their parent. */
export const sortTableTree = <T extends object>(
  data: readonly T[],
  sort: TableSortState,
  options: {
    readonly childrenKey?: string | undefined;
    readonly comparators?:
      | Readonly<Record<string, TableSortComparator<T>>>
      | undefined;
  } = {},
): readonly T[] => {
  if (sort.length === 0) return data;
  const { childrenKey = "children", comparators = {} } = options;
  return sortTableData(
    data.map((item) => {
      const children = fieldOf(item, childrenKey);
      return Array.isArray(children)
        ? {
            ...item,
            [childrenKey]: sortTableTree(children as T[], sort, options),
          }
        : item;
    }),
    sort,
    comparators,
  );
};

/** What a sortable heading's context menu does, Astryx's sort actions. */
export const sortActions = <M>(
  { sort, onSortChange }: TableSortable<M>,
  sortKey: string,
): readonly TableContextAction<M>[] => {
  const current = sort.find((entry) => entry.sortKey === sortKey)?.direction;
  const by = (direction: TableSortDirection) =>
    ({
      id: `sort-${direction}`,
      label: `Sort ${direction}`,
      icon: direction === "ascending" ? "arrowUp" : "arrowDown",
      group: "sort",
      isChecked: current === direction,
      onSelect: onSortChange([{ sortKey, direction }]),
    }) as const;
  return [
    by("ascending"),
    by("descending"),
    ...(current === undefined
      ? []
      : [
          {
            id: "sort-clear",
            label: "Clear sort",
            icon: "close",
            group: "sort-clear",
            onSelect: onSortChange(
              sort.filter((entry) => entry.sortKey !== sortKey),
            ),
          } as const,
        ]),
  ];
};

export const sortHeading = <M, T extends object, R>(
  h: Html.H<M>,
  options: {
    readonly sortable: TableSortable<M>;
    readonly sortKey: string;
    readonly column: TableColumn<T, M, R>;
    readonly keyed: (name: string) => string;
    readonly labelId: string;
  },
) => {
  const { sortable, sortKey, column, keyed, labelId } = options;
  const { sort, onSortChange } = sortable;
  const allowUnsortedState = sortable.allowUnsortedState ?? true;
  const isMultiSortEnabled = sortable.isMultiSortEnabled === true;
  const showsRank = isMultiSortEnabled && sort.length > 1;
  const content = column.header ?? column.key;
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
        onSortChange(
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
