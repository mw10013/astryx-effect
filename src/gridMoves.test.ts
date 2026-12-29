import { assert, describe, it } from "@effect/vitest";

import { gridLanding, gridMove } from "./gridMoves.ts";

/** Ten cells in rows of four; the last row has two. */
const cellsWithout = (...disabled: readonly number[]) =>
  Array.from({ length: 10 }, (_, index) => ({
    id: String(index),
    disabled: disabled.includes(index),
  }));

const move = (
  key: string,
  at: number,
  options: {
    readonly disabled?: readonly number[];
    readonly isRtl?: boolean;
    readonly whole?: boolean;
  } = {},
) =>
  gridMove(key, {
    cells: cellsWithout(...(options.disabled ?? [])),
    columns: 4,
    at,
    ...options,
  });

describe("gridMove", () => {
  it("moves along the cells, through the ends of rows", () => {
    assert.strictEqual(move("ArrowRight", 3), 4);
    assert.strictEqual(move("ArrowLeft", 4), 3);
    assert.strictEqual(move("ArrowRight", 0, { disabled: [1, 2] }), 3);
    assert.strictEqual(move("ArrowLeft", 4, { isRtl: true }), 5);
    assert.strictEqual(move("ArrowRight", 4, { isRtl: true }), 3);
  });

  it("keeps the column up and down, past disabled cells", () => {
    assert.strictEqual(move("ArrowDown", 1), 5);
    assert.strictEqual(move("ArrowUp", 9, { disabled: [5] }), 1);
  });

  it("goes to the ends of the row, or of the grid", () => {
    assert.strictEqual(move("Home", 6), 4);
    assert.strictEqual(move("Home", 6, { disabled: [4] }), 5);
    assert.strictEqual(move("End", 4, { disabled: [7] }), 6);
    assert.strictEqual(move("End", 8), 9);
    assert.strictEqual(move("Home", 6, { whole: true }), 0);
    assert.strictEqual(move("End", 1, { whole: true, disabled: [9] }), 8);
  });

  it("stays in a row with nowhere to go", () => {
    const disabled = [4, 5, 6, 7];
    assert.isUndefined(move("Home", 5, { disabled }));
    assert.isUndefined(move("End", 5, { disabled }));
    assert.isUndefined(move("a", 5));
  });

  it("reports the edge it passes and the column beyond it", () => {
    assert.deepStrictEqual(move("ArrowRight", 9), {
      edge: "after",
      column: 2,
      by: "cell",
    });
    assert.deepStrictEqual(move("ArrowLeft", 0), {
      edge: "before",
      column: 3,
      by: "cell",
    });
    assert.deepStrictEqual(move("ArrowDown", 6), {
      edge: "after",
      column: 2,
      by: "row",
    });
    assert.deepStrictEqual(move("ArrowUp", 2), {
      edge: "before",
      column: 2,
      by: "row",
    });
  });
});

describe("gridLanding", () => {
  const land = (
    passed: Parameters<typeof gridLanding>[3],
    ...disabled: readonly number[]
  ) => gridLanding(cellsWithout(...disabled), 4, 5, passed);

  it("keeps the place, or the nearest cell to it", () => {
    assert.strictEqual(land(null), 5);
    assert.strictEqual(land(null, 5), 6);
    assert.strictEqual(land(null, 5, 6, 7, 8, 9), 4);
    assert.isUndefined(gridLanding([], 4, 5, null));
  });

  it("enters from the edge the last move passed", () => {
    assert.strictEqual(land({ edge: "after", column: 2, by: "cell" }, 0), 1);
    assert.strictEqual(land({ edge: "before", column: 2, by: "cell" }), 9);
    assert.strictEqual(land({ edge: "after", column: 2, by: "row" }), 2);
    assert.strictEqual(land({ edge: "after", column: 2, by: "row" }, 2), 6);
    assert.strictEqual(land({ edge: "before", column: 1, by: "row" }), 9);
    assert.strictEqual(land({ edge: "before", column: 3, by: "row" }), 7);
  });
});
