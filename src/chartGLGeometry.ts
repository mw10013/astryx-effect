import * as Schema from "effect/Schema";

import type {
  BandScale,
  ChartPoint,
  ChartRow,
  ChartValue,
} from "./chartLayout.ts";
import type { HeatmapGLMark } from "./chartMarks.ts";

const XY = Schema.Struct({ x: Schema.Number, y: Schema.Number });
export const HeatmapCell = Schema.Struct({
  index: Schema.Int,
  ...XY.fields,
  width: Schema.Number,
  height: Schema.Number,
  intensity: Schema.Number,
});
export type HeatmapCell = typeof HeatmapCell.Type;

export const GLGeometry = Schema.Union([
  Schema.TaggedStruct("dots", {
    points: Schema.Array(XY),
    diameter: Schema.Number,
  }),
  Schema.TaggedStruct("cells", { cells: Schema.Array(HeatmapCell) }),
  Schema.TaggedStruct("stream", { vertices: Schema.Array(Schema.Number) }),
]);
export type GLGeometry = typeof GLGeometry.Type;

export const chartCategory = (value: ChartValue | undefined) =>
  value === null || value === undefined ? undefined : String(value);

export const heatmapCategories = (
  row: ChartRow,
  xKey: string,
  yKey: string,
) => {
  const x = chartCategory(row[xKey]);
  const y = chartCategory(row[yKey]);
  return x === undefined || y === undefined ? undefined : { x, y };
};

export const heatmapCells = (
  data: readonly ChartRow[],
  mark: HeatmapGLMark,
  xKey: string,
  x: BandScale,
  y: BandScale,
): readonly HeatmapCell[] => {
  let min = Infinity;
  let max = -Infinity;
  for (const row of data) {
    if (heatmapCategories(row, xKey, mark.yKey) === undefined) continue;
    const value = row[mark.key];
    if (typeof value !== "number" || !Number.isFinite(value)) continue;
    min = Math.min(min, value);
    max = Math.max(max, value);
  }
  const [lo, hi] =
    mark.domain?.every(Number.isFinite) === true
      ? mark.domain
      : Number.isFinite(min)
        ? [min, max]
        : [0, 1];
  const gap = Number.isFinite(mark.cellGap)
    ? Math.max(0, mark.cellGap ?? 0)
    : 1;
  const width = x.step - gap;
  const height = y.step - gap;
  if (width <= 0 || height <= 0) return [];
  return data.flatMap((row, index) => {
    const category = heatmapCategories(row, xKey, mark.yKey);
    if (category === undefined) return [];
    const left = x.at(category.x);
    const top = y.at(category.y);
    if (left === undefined || top === undefined) return [];
    const raw = row[mark.key];
    const value = typeof raw === "number" && Number.isFinite(raw) ? raw : 0;
    return [
      {
        index,
        x: left + (x.bandwidth - width) / 2,
        y: top + (y.bandwidth - height) / 2,
        width,
        height,
        intensity: Math.max(0, Math.min(1, (value - lo) / (hi - lo || 1))),
      },
    ];
  });
};

export const streamSamples = (
  points: readonly ChartPoint[],
  limit: number,
): readonly number[] => {
  const samples: number[] = [];
  for (
    let index = points.length - 1;
    index >= 0 && samples.length < limit;
    index--
  ) {
    const point = points[index];
    if (
      point !== undefined &&
      Number.isFinite(point.x) &&
      Number.isFinite(point.y)
    )
      samples.push(index);
  }
  return samples.toReversed();
};

export const streamVertices = (
  points: readonly ChartPoint[],
  samples: readonly number[],
  lineWidth: number,
): readonly number[] => {
  if (!(lineWidth > 0)) return [];
  const vertices: number[] = [];
  for (let index = 1; index < samples.length; index++) {
    const before = points[samples[index - 1] ?? -1];
    const after = points[samples[index] ?? -1];
    if (before === undefined || after === undefined) continue;
    const dx = after.x - before.x;
    const dy = after.y - before.y;
    const length = Math.hypot(dx, dy);
    if (!(length > 0) || !Number.isFinite(length)) continue;
    const x = ((-dy / length) * lineWidth) / 2;
    const y = ((dx / length) * lineWidth) / 2;
    vertices.push(
      before.x + x,
      before.y + y,
      before.x - x,
      before.y - y,
      after.x + x,
      after.y + y,
      after.x + x,
      after.y + y,
      before.x - x,
      before.y - y,
      after.x - x,
      after.y - y,
    );
  }
  return vertices;
};

export type RGBA = readonly [number, number, number, number];

const BLACK: RGBA = [0, 0, 0, 1];

export const packVertices = (
  geometry: GLGeometry,
  palette: readonly RGBA[],
): Float32Array => {
  const vertices: number[] = [];
  const color = palette[0] ?? BLACK;
  switch (geometry._tag) {
    case "dots": {
      for (const point of geometry.points)
        vertices.push(point.x, point.y, ...color);
      break;
    }
    case "stream": {
      for (let i = 0; i < geometry.vertices.length; i += 2)
        vertices.push(
          geometry.vertices[i] ?? 0,
          geometry.vertices[i + 1] ?? 0,
          ...color,
        );
      break;
    }
    case "cells": {
      for (const cell of geometry.cells) {
        const stop = cell.intensity * Math.max(0, palette.length - 1);
        const index = Math.floor(stop);
        const from = palette[index] ?? BLACK;
        const to = palette[index + 1] ?? from;
        const rgba = from.map(
          (start, channel) =>
            start + ((to[channel] ?? start) - start) * (stop - index),
        );
        const { x, y, width, height } = cell;
        vertices.push(
          x,
          y,
          ...rgba,
          x + width,
          y,
          ...rgba,
          x,
          y + height,
          ...rgba,
          x,
          y + height,
          ...rgba,
          x + width,
          y,
          ...rgba,
          x + width,
          y + height,
          ...rgba,
        );
      }
      break;
    }
  }
  return new Float32Array(vertices);
};
