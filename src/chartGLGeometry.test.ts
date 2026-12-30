import { assert, describe, it } from "@effect/vitest";

import { chartGeometry } from "./Chart.ts";
import {
  packVertices,
  streamSamples,
  streamVertices,
} from "./chartGLGeometry.ts";
import { chartGLSummary } from "./chartGLSummary.ts";
import { eligibleDots, layout, pickPoint } from "./chartLayout.ts";
import {
  dotGL,
  dotGLInteractive,
  heatmapGL,
  line,
  streamGL,
} from "./chartMarks.ts";

describe("WebGL mark geometry", () => {
  it("reuses each chart's geometry across shared and equivalent input arrays", () => {
    const data = [
      { x: 0, load: 10 },
      { x: 1, load: 20 },
    ];
    const series = [dotGLInteractive("load")];
    const props = { data, series, xKey: "x" };
    const left = {};
    const right = {};
    const measurement = {
      width: 320,
      metrics: { fontSize: 12, lineHeight: 16 },
      leftAxisWidth: null,
    };
    const wide = { ...measurement, width: 800 };
    const narrowGeometry = chartGeometry(left, props, measurement);
    const wideGeometry = chartGeometry(right, props, wide);
    assert.isAbove(wideGeometry.plot.plotWidth, narrowGeometry.plot.plotWidth);
    assert.strictEqual(chartGeometry(left, props, measurement), narrowGeometry);
    assert.strictEqual(chartGeometry(right, props, wide), wideGeometry);
    assert.strictEqual(
      chartGeometry(
        left,
        {
          ...props,
          data: data.map((row) => ({ ...row })),
          series: [dotGLInteractive("load")],
        },
        measurement,
      ),
      narrowGeometry,
    );
    assert.notStrictEqual(
      chartGeometry(
        left,
        {
          ...props,
          data: [
            { x: 0, load: 30 },
            { x: 1, load: 20 },
          ],
        },
        measurement,
      ),
      narrowGeometry,
    );
  });

  it("rebuilds axis label plans when equivalent axis objects are replaced", () => {
    const key = {};
    const props = {
      data: [{ region: "North America", load: 10 }],
      series: [line("load")],
      xKey: "region",
    };
    const axis = { position: "bottom" } as const;
    const measurement = {
      width: 320,
      metrics: { fontSize: 12, lineHeight: 16 },
      leftAxisWidth: null,
    };
    const original = chartGeometry(
      key,
      { ...props, axes: [axis] },
      measurement,
    );
    assert.isTrue(original.plot.labelPlans.has(axis));
    assert.strictEqual(
      chartGeometry(key, { ...props, axes: [axis] }, measurement),
      original,
    );
    const replacement = { ...axis };
    const updated = chartGeometry(
      key,
      { ...props, axes: [replacement] },
      measurement,
    );
    assert.isTrue(updated.plot.labelPlans.has(replacement));
  });

  it("tiles numeric category keys beneath their band centers", () => {
    const plot = layout(
      {
        margin: { left: 0, right: 0, top: 0, bottom: 0 },
        height: 80,
        xKey: "day",
        data: [
          { day: 1, shift: "AM", count: -1 },
          { day: 2, shift: "PM", count: 12 },
          { day: null, shift: "Unknown", count: 15 },
          { day: "Wednesday", count: 16 },
        ],
        series: [
          heatmapGL({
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
        { index: 0, x: 1, y: 1, width: 48, height: 38, intensity: 0 },
        { index: 1, x: 51, y: 41, width: 48, height: 38, intensity: 1 },
      ],
    );
  });

  it("excludes missing categories from the WebGL text summary", () => {
    assert.equal(
      chartGLSummary(
        [
          { label: "API", load: 5 },
          { label: "null", load: 7 },
          { label: null, load: 80 },
          { load: 90 },
        ],
        dotGL("load"),
        "label",
        true,
      ),
      "load cannot be drawn because WebGL is unavailable. 2 points. label: 2 categories. load: 5 to 7.",
    );
  });

  it("packs cell triangles using the adjacent ramp stops, including alpha", () => {
    const vertices = packVertices(
      {
        _tag: "cells",
        cells: [{ index: 0, x: 1, y: 2, width: 3, height: 4, intensity: 0.75 }],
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

  it("keeps the latest finite samples and their original indices", () => {
    const points = [4, 2, NaN, 2, NaN].map((y, index) => ({
      x: index,
      y,
      y0: 0,
    }));
    const samples = streamSamples(points, 2);
    assert.deepEqual(samples, [1, 3]);
    assert.deepEqual(
      streamVertices(points, samples, 4),
      [1, 4, 1, 0, 3, 4, 3, 4, 1, 0, 3, 0],
    );
    assert.deepEqual(streamVertices(points, [3], 4), []);
    assert.deepEqual(streamVertices(points, samples, 0), []);
  });

  it("keeps a numeric stream scale when rows lack finite samples", () => {
    const plot = layout(
      {
        xKey: "x",
        data: [
          { x: 1, value: 2 },
          { x: null, value: 9 },
          { x: 3, value: 4 },
          { x: 4, value: 6 },
          { x: 5, value: NaN },
        ],
        series: [streamGL({ bufferSize: 2 })],
      },
      300,
    );
    assert.strictEqual(plot.x._tag, "linear");
    const stream = plot.series[0];
    assert.deepEqual(stream?._tag === "streamGL" ? stream.samples : [], [2, 3]);
  });

  it("rejects incompatible y scales even for callers without Chart's types", () => {
    const heat = heatmapGL({
      yKey: "shift",
      valueKey: "count",
      colorRange: ["#fff"],
    });
    assert.throws(
      () =>
        layout(
          {
            xKey: "day",
            data: [],
            series: [heat, line("rate")],
          },
          100,
        ),
      /heatmapGL \(count\) and line \(rate\)/u,
    );
    assert.throws(
      () =>
        layout(
          {
            xKey: "day",
            data: [],
            series: [heat, { ...heat, key: "total", yKey: "team" }],
          },
          100,
        ),
      /heatmapGL \(count\) and heatmapGL \(total\)/u,
    );
  });

  it("picks the last painted mark at coincident WebGL dots", () => {
    const plot = layout(
      {
        xKey: "x",
        data: [{ x: 1, a: 1, b: 1 }],
        series: [dotGLInteractive("a"), dotGL("b")],
      },
      400,
    );
    const dots = eligibleDots(plot);
    const point = dots[0];
    assert.isDefined(point);
    if (point === undefined) return;
    assert.deepEqual(
      pickPoint(dots, [], {
        x: point.x,
        y: point.y,
        pointerType: "mouse",
        buttons: 0,
        pressure: 0,
      }),
      { index: 0, series: 1, mode: "point" },
    );
  });
});
