import { assert, describe, it } from "@effect/vitest";

import { resizeColumns } from "./tableResize.ts";

const columns = [
  { key: "a", width: 200, minimum: 100 },
  { key: "b", width: 150, minimum: 100 },
  { key: "c", width: 250, minimum: 200 },
];
const resize = (
  delta: number,
  options: { readonly trades?: boolean; readonly maximum?: number } = {},
) =>
  resizeColumns(columns, {
    index: 0,
    delta,
    trades: false,
    maximum: Number.POSITIVE_INFINITY,
    ...options,
  });

describe("resizeColumns", () => {
  it("takes from the last column, then widens the table", () => {
    assert.deepStrictEqual(resize(30), [230, 150, 220]);
    assert.deepStrictEqual(resize(120), [320, 150, 200]);
  });

  it("trades with the next column and stops at its minimum", () => {
    assert.deepStrictEqual(resize(30, { trades: true }), [230, 120, 250]);
    assert.deepStrictEqual(resize(90, { trades: true }), [250, 100, 250]);
  });

  it("stays between the minimum and the maximum", () => {
    assert.deepStrictEqual(resize(-500), [100, 150, 350]);
    assert.deepStrictEqual(resize(500, { maximum: 260 }), [260, 150, 200]);
  });
});
