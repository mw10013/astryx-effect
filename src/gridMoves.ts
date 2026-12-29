/** Where the keys take focus in a grid. `GridFocus` applies them. */

import * as ListNavigation from "effect/ui/kit/ListNavigation";

/** A place in the grid; one that is `disabled` keeps it and is skipped. */
export interface GridCell {
  readonly id: string;
  readonly disabled?: boolean | undefined;
}

/** A move past the first or last cell the keys can reach. */
export interface PassedEdge {
  readonly edge: "before" | "after";
  /** The column the move would land in, from 0. */
  readonly column: number;
  /** `cell` for a move along the row, `row` for one up or down. */
  readonly by: "cell" | "row";
}

/** The nearest cell to `from` that takes focus, every `step` cells. */
const reach = (
  cells: readonly GridCell[],
  from: number,
  step: number,
): number | undefined => {
  for (let index = from; index >= 0 && index < cells.length; index += step) {
    if (ListNavigation.available(cells[index])) return index;
  }
  return undefined;
};

const nearest = (cells: readonly GridCell[], at: number) => {
  const index = Math.max(0, Math.min(at, cells.length - 1));
  return reach(cells, index, 1) ?? reach(cells, index, -1);
};

/**
 * The cell `key` moves to from `at`, the edge it passes, or `undefined` when
 * it does nothing. `whole` is Ctrl or Command, which takes Home and End to the
 * ends of the grid.
 */
export const gridMove = (
  key: string,
  {
    cells,
    columns,
    at,
    isRtl = false,
    whole = false,
  }: {
    readonly cells: readonly GridCell[];
    readonly columns: number;
    readonly at: number;
    readonly isRtl?: boolean | undefined;
    readonly whole?: boolean | undefined;
  },
): number | PassedEdge | undefined => {
  const column = at % columns;
  const rowStart = at - column;
  const rowEnd = Math.min(rowStart + columns, cells.length) - 1;
  const along = ListNavigation.arrowKeys("horizontal", isRtl);
  switch (key) {
    case along.next: {
      return (
        reach(cells, at + 1, 1) ?? {
          edge: "after",
          column: (column + 1) % columns,
          by: "cell",
        }
      );
    }
    case along.previous: {
      return (
        reach(cells, at - 1, -1) ?? {
          edge: "before",
          column: (column + columns - 1) % columns,
          by: "cell",
        }
      );
    }
    case "ArrowDown": {
      return (
        reach(cells, at + columns, columns) ?? {
          edge: "after",
          column,
          by: "row",
        }
      );
    }
    case "ArrowUp": {
      return (
        reach(cells, at - columns, -columns) ?? {
          edge: "before",
          column,
          by: "row",
        }
      );
    }
    case "Home": {
      return whole
        ? reach(cells, 0, 1)
        : reach(cells.slice(0, rowEnd + 1), rowStart, 1);
    }
    case "End": {
      if (whole) return reach(cells, cells.length - 1, -1);
      const index = reach(cells, rowEnd, -1);
      return index === undefined || index < rowStart ? undefined : index;
    }
    default: {
      return undefined;
    }
  }
};

/**
 * Where focus goes when new cells replace the focused one: past the edge the
 * last move left by, or else as near as can be to where it was.
 */
export const gridLanding = (
  cells: readonly GridCell[],
  columns: number,
  at: number,
  passed: PassedEdge | null,
): number | undefined => {
  if (passed === null) return nearest(cells, at);
  const { edge, by, column } = passed;
  if (by === "cell") {
    return edge === "after"
      ? reach(cells, 0, 1)
      : reach(cells, cells.length - 1, -1);
  }
  if (edge === "after")
    return reach(cells, column, columns) ?? nearest(cells, 0);
  const lastRow = Math.floor((cells.length - 1) / columns) * columns;
  const from =
    lastRow + column < cells.length
      ? lastRow + column
      : lastRow + column - columns;
  return reach(cells, from, -columns) ?? nearest(cells, cells.length - 1);
};
