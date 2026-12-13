// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's mark factories, from `@astryxdesign/charts` 0.7.24-canary.ge73b067
 * `marks/line.tsx`, `marks/area.tsx`, `marks/bar.tsx` and `marks/dot.tsx`,
 * as data. Astryx's `line('revenue')` returns a `SeriesDef` that resolves
 * and renders itself; here it returns a tagged struct, and `chartLayout.ts`
 * resolves every mark in one pass. The options keep Astryx's names and
 * defaults, which `chartLayout.ts` applies.
 *
 * `formatValue` takes a `ValueFormat` from `chartFormat.ts`, where Astryx
 * takes a function. Left out: function-valued `color` (`ColorAccessor`).
 */

import * as Schema from "effect/Schema";

import { ValueFormat } from "./chartFormat.ts";

/** How a line or an area joins its points. Default `linear`. */
export const Curve = Schema.Literals(["linear", "monotone", "natural", "step"]);
export type Curve = typeof Curve.Type;

/** A `dataVars` value, such as `var(--color-data-categorical-blue)`, or any CSS color. */
export const ChartColor = Schema.String;

export const LineMark = Schema.TaggedStruct("line", {
  key: Schema.String,
  color: Schema.optional(ChartColor),
  curve: Schema.optional(Curve),
  strokeWidth: Schema.optional(Schema.Number),
  dots: Schema.optional(Schema.Boolean),
  label: Schema.optional(Schema.String),
  /** The value's text in the tooltip and the hidden data table. */
  formatValue: Schema.optional(ValueFormat),
});
export type LineMark = typeof LineMark.Type;

export const AreaMark = Schema.TaggedStruct("area", {
  key: Schema.String,
  color: Schema.optional(ChartColor),
  opacity: Schema.optional(Schema.Number),
  curve: Schema.optional(Curve),
  stack: Schema.optional(Schema.String),
  gradient: Schema.optional(Schema.Boolean),
  stroke: Schema.optional(Schema.Boolean),
  label: Schema.optional(Schema.String),
  /** The value's text in the tooltip and the hidden data table. */
  formatValue: Schema.optional(ValueFormat),
});
export type AreaMark = typeof AreaMark.Type;

export const BarMark = Schema.TaggedStruct("bar", {
  key: Schema.String,
  color: Schema.optional(ChartColor),
  opacity: Schema.optional(Schema.Number),
  radius: Schema.optional(Schema.Number),
  stack: Schema.optional(Schema.String),
  group: Schema.optional(Schema.String),
  label: Schema.optional(Schema.String),
  /** The value's text in the tooltip and the hidden data table. */
  formatValue: Schema.optional(ValueFormat),
});
export type BarMark = typeof BarMark.Type;

export const DotMark = Schema.TaggedStruct("dot", {
  key: Schema.String,
  color: Schema.optional(ChartColor),
  radius: Schema.optional(Schema.Number),
  opacity: Schema.optional(Schema.Number),
  dodge: Schema.optional(Schema.Boolean),
  label: Schema.optional(Schema.String),
  /** The value's text in the tooltip and the hidden data table. */
  formatValue: Schema.optional(ValueFormat),
});
export type DotMark = typeof DotMark.Type;

export const Mark = Schema.Union([LineMark, AreaMark, BarMark, DotMark]);
export type Mark = typeof Mark.Type;

type Options<M extends Mark> = Omit<M, "_tag" | "key">;

/** A line through `key`'s values: Astryx's `line(dataKey, options)`. */
export const line = (
  key: string,
  options: Options<LineMark> = {},
): LineMark => ({
  _tag: "line",
  key,
  ...options,
});

/** An area under `key`'s values: Astryx's `area(dataKey, options)`. */
export const area = (
  key: string,
  options: Options<AreaMark> = {},
): AreaMark => ({
  _tag: "area",
  key,
  ...options,
});

/** A bar per row of `key`'s values: Astryx's `bar(dataKey, options)`. */
export const bar = (key: string, options: Options<BarMark> = {}): BarMark => ({
  _tag: "bar",
  key,
  ...options,
});

/** A dot per row of `key`'s values: Astryx's `dot(dataKey, options)`. */
export const dot = (key: string, options: Options<DotMark> = {}): DotMark => ({
  _tag: "dot",
  key,
  ...options,
});
