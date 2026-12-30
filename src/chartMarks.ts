// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's mark factories, from `@astryxdesign/charts` 0.7.35-canary.gdc97b22
 * `marks/line.tsx`, `marks/area.tsx`, `marks/bar.tsx`, `marks/dot.tsx`,
 * the WebGL marks, `marks/referenceLine.tsx`, `marks/errorBar.tsx`,
 * `marks/band.tsx` and `marks/follow.ts`, as data. Astryx's `line('revenue')` returns a
 * `SeriesDef` that resolves and renders itself; here it returns a tagged
 * struct, and `chartLayout.ts` resolves every mark in one pass. The options
 * keep Astryx's names and defaults, which `chartLayout.ts` applies.
 *
 * `referenceLine`, `errorBar` and `band` are Astryx's utility marks: no
 * palette slot, legend item, tooltip row, hover dot or table column. Where
 * Astryx's `series` takes `follow(def)`, a handle to a definition in the
 * same chart, here it takes the key of a mark in the same chart: the first
 * `bar` with that key for an error bar, the first `line` for a band.
 *
 * `formatValue` takes a `ValueFormat` from `chartFormat.ts`, where Astryx
 * takes a function. For bar and dot color accessors, pass the result of
 * `data.map(accessor)` so the mark stays serializable. Left out:
 * the development warnings for a `series` that names no such mark.
 * `streamGL` takes samples via Chart's `data` instead of Astryx's `handleRef`.
 * `heatmapGL` uses Chart's `xKey`, where Astryx's takes its own.
 * Overlapping dots paint and pick in series order, where Astryx draws `dotGL`
 * above every other mark.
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

/** One CSS color or one per input row. Blank or missing entries use the palette. */
const PointColor = Schema.Union([ChartColor, Schema.Array(ChartColor)]);

export const BarMark = Schema.TaggedStruct("bar", {
  key: Schema.String,
  color: Schema.optional(PointColor),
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
  color: Schema.optional(PointColor),
  radius: Schema.optional(Schema.Number),
  opacity: Schema.optional(Schema.Number),
  dodge: Schema.optional(Schema.Boolean),
  label: Schema.optional(Schema.String),
  /** The value's text in the tooltip and the hidden data table. */
  formatValue: Schema.optional(ValueFormat),
});
export type DotMark = typeof DotMark.Type;

const DotGLFields = {
  key: Schema.String,
  color: Schema.optional(ChartColor),
  size: Schema.optional(Schema.Number),
  opacity: Schema.optional(Schema.Number),
  label: Schema.optional(Schema.String),
  formatValue: Schema.optional(ValueFormat),
};

export const DotGLMark = Schema.TaggedStruct("dotGL", DotGLFields);
export type DotGLMark = typeof DotGLMark.Type;

export const DotGLInteractiveMark = Schema.TaggedStruct(
  "dotGLInteractive",
  DotGLFields,
);
export type DotGLInteractiveMark = typeof DotGLInteractiveMark.Type;

export const HeatmapGLMark = Schema.TaggedStruct("heatmapGL", {
  key: Schema.String,
  yKey: Schema.String,
  colorRange: Schema.Array(ChartColor),
  domain: Schema.optional(Schema.Tuple([Schema.Number, Schema.Number])),
  cellGap: Schema.optional(Schema.Number),
  color: Schema.optional(ChartColor),
  label: Schema.optional(Schema.String),
  formatValue: Schema.optional(ValueFormat),
});
export type HeatmapGLMark = typeof HeatmapGLMark.Type;

export const StreamGLMark = Schema.TaggedStruct("streamGL", {
  key: Schema.String,
  color: Schema.optional(ChartColor),
  bufferSize: Schema.optional(Schema.Number),
  lineWidth: Schema.optional(Schema.Number),
  opacity: Schema.optional(Schema.Number),
  label: Schema.optional(Schema.String),
  formatValue: Schema.optional(ValueFormat),
});
export type StreamGLMark = typeof StreamGLMark.Type;

const ReferenceLineStyle = {
  /** Default `var(--color-border-emphasized)`. */
  color: Schema.optional(ChartColor),
  /** Default 1. */
  strokeWidth: Schema.optional(Schema.Number),
  /** Default `6 3`. */
  strokeDasharray: Schema.optional(Schema.String),
  label: Schema.optional(Schema.String),
  /**
   * Where the label sits: along a horizontal line, its start or end; on a
   * vertical one, the plot's bottom or top. Default `end`.
   */
  labelPosition: Schema.optional(Schema.Literals(["start", "end"])),
  /** The fill opacity of a range, with `y2` or `x2`. Default 0.1. */
  bandOpacity: Schema.optional(Schema.Number),
};

/**
 * Vertical, at `x`, or a range from `x` to `x2`: a number on a numeric x axis,
 * a category on a categorical one, where a range covers both whole.
 */
const VerticalReferenceLineMark = Schema.TaggedStruct("referenceLine", {
  x: Schema.Union([Schema.Number, Schema.String]),
  x2: Schema.optional(Schema.Union([Schema.Number, Schema.String])),
  y: Schema.optional(Schema.Never),
  y2: Schema.optional(Schema.Never),
  ...ReferenceLineStyle,
});

/**
 * A line across the plot at fixed values, or a shaded range between two. An
 * automatic axis range widens to include its values.
 */
export const ReferenceLineMark = Schema.Union([
  /** Horizontal, at `y`, or a range from `y` to `y2`. */
  Schema.TaggedStruct("referenceLine", {
    y: Schema.Number,
    y2: Schema.optional(Schema.Number),
    x: Schema.optional(Schema.Never),
    x2: Schema.optional(Schema.Never),
    ...ReferenceLineStyle,
  }),
  VerticalReferenceLineMark,
]);
export type ReferenceLineMark = typeof ReferenceLineMark.Type;

/** A whisker per row from `low`'s value to `high`'s, with a cap at each end. */
export const ErrorBarMark = Schema.TaggedStruct("errorBar", {
  high: Schema.String,
  low: Schema.String,
  /** Default `var(--color-text-primary)`. */
  color: Schema.optional(ChartColor),
  /** Default 1.5. */
  strokeWidth: Schema.optional(Schema.Number),
  /** The caps' width in pixels. Default 8. */
  capWidth: Schema.optional(Schema.Number),
  /**
   * The key of a `bar` in the same chart, whose x each whisker takes, also
   * when bars are grouped. Without such a bar, the whiskers keep their own x.
   */
  series: Schema.optional(Schema.String),
});
export type ErrorBarMark = typeof ErrorBarMark.Type;

const BandBounds = {
  upper: Schema.String,
  lower: Schema.String,
  /** Default 0.15. */
  opacity: Schema.optional(Schema.Number),
};

/**
 * The area between `lower`'s and `upper`'s values, such as a confidence
 * interval, in its own `color` or the color of the line it follows.
 */
export const BandMark = Schema.Union([
  Schema.TaggedStruct("band", {
    ...BandBounds,
    /** Default `var(--color-accent)`. */
    color: Schema.optional(ChartColor),
    series: Schema.optional(Schema.Never),
  }),
  Schema.TaggedStruct("band", {
    ...BandBounds,
    /**
     * The key of a `line` in the same chart, whose color the band paints.
     * Without such a line, it paints `var(--color-accent)`.
     */
    series: Schema.String,
    color: Schema.optional(Schema.Never),
  }),
]);
export type BandMark = typeof BandMark.Type;

export const CandlestickMark = Schema.TaggedStruct("candlestick", {
  key: Schema.String,
  open: Schema.String,
  high: Schema.String,
  low: Schema.String,
  close: Schema.String,
  upColor: Schema.optional(ChartColor),
  downColor: Schema.optional(ChartColor),
  formatValue: Schema.optional(ValueFormat),
  label: Schema.optional(Schema.String),
  color: Schema.optional(Schema.Never),
});
export type CandlestickMark = typeof CandlestickMark.Type;

export const TrendLineMark = Schema.TaggedStruct("trendLine", {
  key: Schema.String,
  color: Schema.optional(ChartColor),
  curve: Schema.optional(Curve),
  strokeWidth: Schema.optional(Schema.Number),
  strokeDasharray: Schema.optional(Schema.String),
  label: Schema.optional(Schema.String),
});
export type TrendLineMark = typeof TrendLineMark.Type;

const CartesianPrimaryMark = Schema.Union([
  LineMark,
  AreaMark,
  BarMark,
  DotMark,
  DotGLMark,
  DotGLInteractiveMark,
  StreamGLMark,
  CandlestickMark,
]);
/** A mark that draws a series' values, with a palette slot and a legend item. */
export const PrimaryMark = Schema.Union([CartesianPrimaryMark, HeatmapGLMark]);
export type PrimaryMark = typeof PrimaryMark.Type;

/** An annotation beside the series: Astryx's `UTILITY_MARK_TYPES`. */
export const UtilityMark = Schema.Union([
  ReferenceLineMark,
  ErrorBarMark,
  BandMark,
  TrendLineMark,
]);
export type UtilityMark = typeof UtilityMark.Type;

export const CartesianMark = Schema.Union([CartesianPrimaryMark, UtilityMark]);
export const Mark = Schema.Union([CartesianMark, HeatmapGLMark]);
export const HeatmapChartMark = Schema.Union([
  HeatmapGLMark,
  VerticalReferenceLineMark,
]);
export type Mark = typeof Mark.Type;

export const isPrimaryMark = (mark: Mark): mark is PrimaryMark =>
  mark._tag === "line" ||
  mark._tag === "area" ||
  mark._tag === "bar" ||
  mark._tag === "dot" ||
  mark._tag === "dotGL" ||
  mark._tag === "dotGLInteractive" ||
  mark._tag === "heatmapGL" ||
  mark._tag === "streamGL" ||
  mark._tag === "candlestick";

type Options<M extends PrimaryMark> = Omit<M, "_tag" | "key">;

type UtilityOptions<M extends UtilityMark> = M extends unknown
  ? Omit<M, "_tag">
  : never;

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

/** A WebGL dot per row, sized by diameter in CSS pixels. */
export const dotGL = (
  key: string,
  options: Options<DotGLMark> = {},
): DotGLMark => ({ _tag: "dotGL", key, ...options });

/** WebGL dots with the chart's point tooltip enabled by default. */
export const dotGLInteractive = (
  key: string,
  options: Options<DotGLInteractiveMark> = {},
): DotGLInteractiveMark => ({ _tag: "dotGLInteractive", key, ...options });

/** A WebGL cell per row, colored by its `valueKey` against the ramp. */
export const heatmapGL = ({
  valueKey,
  ...options
}: Omit<Options<HeatmapGLMark>, "color"> & {
  readonly valueKey: string;
}): HeatmapGLMark => ({
  _tag: "heatmapGL",
  key: valueKey,
  ...options,
  color: options.colorRange.at(-1),
});

/**
 * A WebGL line through the most recent rows (500 by default). Supply new
 * samples through Chart's `data` prop in arrival order, with numeric x.
 */
export const streamGL = ({
  key = "value",
  ...options
}: Options<StreamGLMark> & { readonly key?: string } = {}): StreamGLMark => ({
  _tag: "streamGL",
  key,
  ...options,
});

/**
 * A horizontal line at `y` or a vertical one at `x`, or a range to `y2` or
 * `x2`: Astryx's `referenceLine(options)`.
 */
export const referenceLine = (
  options: UtilityOptions<ReferenceLineMark>,
): ReferenceLineMark => ({ _tag: "referenceLine", ...options });

/** Whiskers from `low` to `high`: Astryx's `errorBar(options)`. */
export const errorBar = (
  options: UtilityOptions<ErrorBarMark>,
): ErrorBarMark => ({
  _tag: "errorBar",
  ...options,
});

/** The area from `lower` to `upper`: Astryx's `band(options)`. */
export const band = (options: UtilityOptions<BandMark>): BandMark => ({
  _tag: "band",
  ...options,
});

/** Draws each complete open, high, low and close row as a candle. */
export const candlestick = (
  options: Omit<CandlestickMark, "_tag" | "key" | "color">,
): CandlestickMark => ({
  ...options,
  _tag: "candlestick",
  key: `ohlc-${options.close}`,
});

/** A dashed trend through the supplied values, joining across missing rows. */
export const trendLine = (
  key: string,
  options: Omit<TrendLineMark, "_tag" | "key"> = {},
): TrendLineMark => ({ ...options, _tag: "trendLine", key });

export const primaryDataKeys = (mark: PrimaryMark): readonly string[] =>
  mark._tag === "candlestick"
    ? [mark.open, mark.high, mark.low, mark.close]
    : [mark.key];
