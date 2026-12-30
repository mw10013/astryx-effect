import { assert, describe, it } from "@effect/vitest";

import {
  distanceToLine,
  insideRounded,
  intersect,
  isEmpty,
  isNear,
  rectOf,
  sampleGrid,
} from "#scripts/lib/parity-facts/geometry.ts";

const BOX = rectOf(0, 0, 20, 20);

describe("parity geometry", () => {
  it("cuts a rect by a clip, and calls a sliver of a pixel empty", () => {
    assert.deepStrictEqual(
      intersect(BOX, rectOf(10, -5, 30, 5)),
      rectOf(10, 0, 20, 5),
    );
    assert.isTrue(isEmpty(intersect(BOX, rectOf(19.8, 0, 30, 20))));
  });

  it("matches edges within a distance", () => {
    assert.isTrue(isNear(BOX, rectOf(0.5, 0, 20.5, 20), 0.75));
    assert.isFalse(isNear(BOX, rectOf(1, 0, 21, 20), 0.75));
  });

  it("leaves the cut corner of a rounded box out", () => {
    const corner = { x: 1, y: 1 };
    assert.isTrue(insideRounded(BOX, [0, 0, 0, 0], corner));
    assert.isFalse(insideRounded(BOX, [10, 0, 0, 0], corner));
    assert.isTrue(insideRounded(BOX, [10, 0, 0, 0], { x: 10, y: 10 }));
  });

  it("spreads sample points inside the edges", () => {
    const points = sampleGrid(BOX);
    assert.strictEqual(points.length, 25);
    assert.deepStrictEqual(points[0], { x: 1, y: 1 });
    assert.deepStrictEqual(points[24], { x: 19, y: 19 });
  });

  it("measures a point's distance to a polyline", () => {
    const line = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
    ];
    assert.strictEqual(distanceToLine({ x: 5, y: 3 }, line), 3);
    assert.strictEqual(distanceToLine({ x: 14, y: 10 }, line), 4);
  });
});
