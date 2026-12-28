import { assert, describe, it } from "@effect/vitest";

import { FITTED, geometryOf, moved, resized } from "./lightboxZoom.ts";

// A 400 by 200 photo centred in a 400 by 400 stage.
const stage = geometryOf(
  { width: 400, height: 400, fit: { x: 0, y: 100, width: 400, height: 200 } },
  800,
  1,
);
const center = { x: 200, y: 200 };

describe("lightboxZoom", () => {
  it("limits the zoom to the larger of a fill and six times the image's pixels", () => {
    assert.strictEqual(stage.doubleTapScale, 2);
    assert.strictEqual(stage.maxScale, 12);
    assert.strictEqual(moved(stage, FITTED, center, center, 50).scale, 12);
    assert.deepStrictEqual(moved(stage, FITTED, center, center, 0.5), FITTED);
  });

  it("keeps the point in place, but leaves no gap at an edge", () => {
    assert.deepStrictEqual(moved(stage, FITTED, center, center, 2), {
      x: -200,
      y: -100,
      scale: 2,
    });
    const zoomed = moved(stage, FITTED, center, center, 4);
    assert.deepStrictEqual(
      moved(stage, zoomed, center, { x: 5000, y: 200 }, 4),
      { x: 0, y: zoomed.y, scale: 4 },
    );
  });

  it("keeps the photo's size and centre when the stage resizes", () => {
    const wide = geometryOf(
      {
        width: 800,
        height: 400,
        fit: { x: 0, y: 0, width: 800, height: 400 },
      },
      800,
      1,
    );
    const zoomed = moved(stage, FITTED, center, center, 4);
    assert.deepStrictEqual(resized(stage, wide, zoomed), {
      x: -400,
      y: -200,
      scale: 2,
    });
  });
});
