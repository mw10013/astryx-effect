import { assert, describe, it } from "@effect/vitest";

import { packVertices, streamVertices } from "./chartGLGeometry.ts";
import { layout } from "./chartLayout.ts";
import { heatmapGL } from "./chartMarks.ts";

describe("WebGL mark geometry", () => {
  it("tiles numeric category keys beneath their band centers", () => {
    const plot = layout(
      {
        margin: { left: 0, right: 0, top: 0, bottom: 0 },
        height: 80,
        xKey: "day",
        data: [
          { day: 1, shift: "AM", count: -1 },
          { day: 2, shift: "PM", count: 12 },
        ],
        series: [
          heatmapGL({
            xKey: "day",
            yKey: "shift",
            valueKey: "count",
            colorRange: ["#000", "#fff"],
            domain: [0, 10],
            cellGap: 2,
          }),
        ],
      },
      100,
    );
    assert.deepEqual(plot.x.domain, ["1", "2"]);
    assert.deepEqual(plot.yBand?.domain, ["AM", "PM"]);
    assert.deepEqual(
      plot.series[0]?._tag === "heatmapGL" && plot.series[0].cells,
      [
        { x: 1, y: 1, width: 48, height: 38, intensity: 0 },
        { x: 51, y: 41, width: 48, height: 38, intensity: 1 },
      ],
    );
  });

  it("packs cell triangles using the adjacent ramp stops, including alpha", () => {
    const vertices = packVertices(
      {
        _tag: "cells",
        cells: [{ x: 1, y: 2, width: 3, height: 4, intensity: 0.75 }],
      },
      [
        [0, 0, 0, 1],
        [1, 0, 0, 1],
        [1, 0, 1, 0.5],
      ],
    );
    assert.lengthOf(vertices, 36);
    assert.deepEqual(
      vertices.subarray(0, 6),
      Float32Array.of(1, 2, 1, 0, 0.5, 0.75),
    );
    assert.deepEqual(
      vertices.subarray(-6),
      Float32Array.of(4, 6, 1, 0, 0.5, 0.75),
    );
  });

  it("packs only retained stream segments with positive width and leaves gaps", () => {
    const points = [4, 2, 2, NaN, 6].map((y, index) => ({
      x: index,
      y,
      y0: 0,
    }));
    assert.deepEqual(
      streamVertices(points, 1, 4),
      [1, 4, 1, 0, 2, 4, 2, 4, 1, 0, 2, 0],
    );
    assert.deepEqual(streamVertices(points, 2, 4), []);
    assert.deepEqual(streamVertices(points, 0, 0), []);
  });
});
