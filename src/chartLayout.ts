// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's chart layout, from `@astryxdesign/charts` 0.7.35-canary.gdc97b22
 * `layout.ts` and each mark's `resolve`: the shared x and y scales, the y
 * domain policy, stacking, bar grouping, and one point per series per row.
 * Pure, with no Effect UI.
 *
 * The utility marks follow `marks/referenceLine.tsx`, `marks/errorBar.tsx`,
 * `marks/band.tsx`, `marks/follow.ts` and `domainHint.ts`: a reference line's
 * values widen an automatic axis range, as its domain hint does, and a band
 * or an error bar finds the mark its `series` names here, where Astryx's
 * `follow()` resolves a handle. The geometry each draws is computed here, as
 * its `render` does.
 *
 * x is laid out against `W`, the plot width: the measured width once the
 * chart has one, and 1 before that, so x positions are fractions of the plot
 * and the chart's SVG stretches them across any width. y is in pixels, since
 * the height is a prop. With a measured width the numbers are Astryx's own.
 *
 * The linear and band arithmetic is `d3-scale`'s, written out: `d3-scale`
 * costs more than the few lines it would replace. Ticks and stacking are
 * `d3-array`'s and `d3-shape`'s, as in Astryx.
 *
 * The inset of an edge with category labels grows to hold them, as in
 * `labelRoom.ts`. Its store exists because Astryx's axes render after the
 * chart lays out; here the layout plans the labels itself.
 */

import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import { truncateCharacters } from "@astryxdesign/core/utils";
import { tickIncrement, ticks } from "d3-array";
import {
  curveLinear,
  curveMonotoneX,
  curveNatural,
  curveStep,
  area as d3Area,
  line,
  stack,
  stackOffsetNone,
  stackOrderNone,
} from "d3-shape";
import * as Schema from "effect/Schema";

import type { ChartAxisProps } from "./ChartAxis.ts";
import { DEFAULT_SERIES_COLOR, seriesColors } from "./chartColors.ts";
import { formatValueText } from "./chartFormat.ts";
import {
  heatmapCategories,
  type HeatmapCell,
  heatmapCells,
  streamSamples,
} from "./chartGLGeometry.ts";
import { safeTickCount } from "./ChartGrid.ts";
import {
  type CategoryLabelPlan,
  DEFAULT_LABEL_METRICS,
  type LabelMetrics,
  planCategoryLabels,
} from "./chartLabelFit.ts";
import {
  type AreaMark,
  type BandMark,
  type BarMark,
  type CandlestickMark,
  type Curve,
  type DotGLInteractiveMark,
  type DotGLMark,
  type DotMark,
  type ErrorBarMark,
  type HeatmapGLMark,
  isPrimaryMark,
  type LineMark,
  type Mark,
  primaryDataKeys,
  type PrimaryMark,
  type ReferenceLineMark,
  type StreamGLMark,
  type TrendLineMark,
  type UtilityMark,
} from "./chartMarks.ts";

/** One field's value in a row of chart data. */
export const ChartValue = Schema.NullOr(
  Schema.Union([Schema.Number, Schema.String]),
);
export type ChartValue = typeof ChartValue.Type;

/** One row of chart data: the x field and each series' field. */
export const ChartRow = Schema.Record(Schema.String, ChartValue);
export type ChartRow = typeof ChartRow.Type;

/**
 * How the y domain is derived when `yDomain` is not set. Default `auto`.
 * - `auto`: bars and areas keep a zero baseline; a chart of lines and dots
 *   gets headroom so points don't touch the edges.
 * - `zero`: symmetric around zero, for values on both sides of it such as
 *   profit and loss. It does not mean "start at zero".
 * - `data`: a tight fit to the data, with no zero and no headroom.
 */
export const YBaseline = Schema.Literals(["auto", "zero", "data"]);
export type YBaseline = typeof YBaseline.Type;

/** The plot's inset from the chart's edges, in pixels. */
export const ChartMargin = Schema.Struct({
  top: Schema.Number,
  right: Schema.Number,
  bottom: Schema.Number,
  left: Schema.Number,
});
export type ChartMargin = typeof ChartMargin.Type;

/** A margin override: each side given replaces the default's. */
export const ChartMarginInput = Schema.Struct({
  top: Schema.optional(Schema.Number),
  right: Schema.optional(Schema.Number),
  bottom: Schema.optional(Schema.Number),
  left: Schema.optional(Schema.Number),
});
export type ChartMarginInput = typeof ChartMarginInput.Type;

/** An explicit `[min, max]`. */
export const ChartDomain = Schema.Tuple([Schema.Number, Schema.Number]);

export interface LayoutInput {
  readonly calendar?: string | undefined;
  readonly data: readonly ChartRow[];
  readonly xKey: string;
  readonly series: readonly Mark[];
  readonly height?: number | undefined;
  readonly margin?: ChartMarginInput | undefined;
  readonly yBaseline?: YBaseline | undefined;
  readonly yDomain?: readonly [number, number] | undefined;
  readonly xDomain?: readonly [number, number] | undefined;
  readonly axes?: readonly ChartAxisProps[] | undefined;
  readonly bottomAxisTitle?: string | undefined;
  readonly leftAxisTitle?: string | undefined;
  readonly alignsLabelsWithHeading?: boolean | undefined;
}

export const AXIS_TITLE_ALLOWANCE = 24;

export interface TextMeasure {
  readonly metrics: LabelMetrics;
  readonly leftAxisWidth: number | null;
}

export interface LinearScale {
  readonly _tag: "linear";
  readonly domain: readonly [number, number];
  readonly range: readonly [number, number];
  /** The position of a value; `NaN` for `NaN`. */
  readonly at: (value: number) => number;
  /** d3's ticks over the domain, about `count` of them. */
  readonly ticks: (count: number) => readonly number[];
}

export interface BandScale {
  readonly _tag: "band";
  readonly domain: readonly string[];
  readonly step: number;
  readonly bandwidth: number;
  /** The start of a category's band; `undefined` outside the domain. */
  readonly at: (value: string) => number | undefined;
}

export type XScale = LinearScale | BandScale;

/**
 * A series' position at one row: `x` and `y` at the value, `y0` at its
 * baseline (zero, or the layer below in a stack). A missing value is `NaN`.
 */
export interface ChartPoint {
  readonly x: number;
  readonly y: number;
  readonly y0: number;
}

/** One bar's path `d` and the row it draws. */
export interface BarPath {
  readonly index: number;
  readonly d: string;
}

/** A straight line in plot units. */
export interface Segment {
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
}

/** A rectangle in plot units. */
export interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/**
 * A reference line's label badge. Its left edge is `anchor`, in plot units,
 * plus `shift` pixels, kept within `badgeBounds`; its top, `topY`, and its
 * width are in pixels.
 */
export interface AnnotationBadge {
  readonly anchor: number;
  readonly shift: number;
  readonly topY: number;
  readonly width: number;
  readonly text: string;
}

export interface Candle {
  readonly x: number;
  readonly highY: number;
  readonly lowY: number;
  readonly bodyY: number;
  readonly bodyHeight: number;
  readonly color: string;
}

/**
 * One series laid out, tagged by its mark: a point per row of `data`, in
 * order, its color, its own or a palette slot, and the mark's geometry.
 */
export type SeriesLayout =
  | {
      readonly _tag: "line";
      readonly mark: LineMark;
      readonly points: readonly ChartPoint[];
      readonly color: string;
      /** The line's path `d`, broken where a point is missing. */
      readonly path: string;
    }
  | {
      readonly _tag: "area";
      readonly mark: AreaMark;
      readonly points: readonly ChartPoint[];
      readonly color: string;
      /** The filled region between each point and its baseline. */
      readonly area: string;
      /** The region's top edge, which the area's stroke draws. */
      readonly path: string;
    }
  | {
      readonly _tag: "bar";
      readonly mark: BarMark;
      readonly points: readonly ChartPoint[];
      readonly color: string;
      /** The bar's width: the band, or its slot when grouped. */
      readonly barWidth: number;
      /** Whether no bar of its stack sits above it, so its corners round. */
      readonly isTopOfStack: boolean;
      /** A path per row with a finite value, grown from its baseline. */
      readonly bars: readonly BarPath[];
    }
  | {
      readonly _tag: "dot";
      readonly mark: DotMark | DotGLMark | DotGLInteractiveMark;
      readonly points: readonly ChartPoint[];
      readonly color: string;
      readonly radius: number;
    }
  | {
      readonly _tag: "heatmapGL";
      readonly mark: HeatmapGLMark;
      readonly points: readonly ChartPoint[];
      readonly color: string;
      readonly cells: readonly HeatmapCell[];
    }
  | {
      readonly _tag: "streamGL";
      readonly mark: StreamGLMark;
      readonly points: readonly ChartPoint[];
      readonly color: string;
      readonly samples: readonly number[];
    }
  | {
      readonly _tag: "candlestick";
      readonly mark: CandlestickMark;
      readonly points: readonly ChartPoint[];
      readonly color: string;
      readonly candles: readonly Candle[];
      readonly bodyWidth: number;
    }
  | {
      readonly _tag: "trendLine";
      readonly mark: TrendLineMark;
      readonly points: readonly ChartPoint[];
      readonly color: string;
      readonly path: string;
      readonly strokeWidth: number;
      readonly badge: AnnotationBadge | undefined;
    }
  | {
      readonly _tag: "referenceLine";
      readonly mark: ReferenceLineMark;
      /** None: a reference line has no rows. */
      readonly points: readonly ChartPoint[];
      readonly color: string;
      /** The shaded range, when it has one in view. */
      readonly band: Box | undefined;
      /** The line, or each edge of the range in view. */
      readonly lines: readonly Segment[];
      /** The label, when it has one. */
      readonly badge: AnnotationBadge | undefined;
    }
  | {
      readonly _tag: "errorBar";
      readonly mark: ErrorBarMark;
      /** At the row's own x, `y` at `high` and `y0` at `low`: what hover reads. */
      readonly points: readonly ChartPoint[];
      readonly color: string;
      /** The points as drawn: at the x of the bar it follows, if any. */
      readonly whiskers: readonly ChartPoint[];
    }
  | {
      readonly _tag: "band";
      readonly mark: BandMark;
      /** `y` at `upper` and `y0` at `lower`. */
      readonly points: readonly ChartPoint[];
      /** Its own, the line's it follows, or the fallback series color. */
      readonly color: string;
      readonly area: string;
    };

/** A series that draws values: a palette slot, legend item and tooltip row. */
export type PrimarySeriesLayout = Extract<
  SeriesLayout,
  { readonly mark: PrimaryMark }
>;

/** Whether a series is a primary one, not a utility mark. */
export const isPrimarySeries = (
  series: SeriesLayout,
): series is PrimarySeriesLayout => isPrimaryMark(series.mark);

export interface Layout {
  readonly calendar: string;
  /** The chart's measured width, or `null` before the mount reports it. */
  readonly width: number | null;
  /** The chart's height in pixels: `height`, or 0 when it is not finite. */
  readonly height: number;
  readonly margin: ChartMargin;
  /** `W`: the plot width in pixels once measured, 1 before. */
  readonly plotWidth: number;
  readonly plotHeight: number;
  readonly x: XScale;
  readonly y: LinearScale;
  readonly yBand?: BandScale;
  readonly series: readonly SeriesLayout[];
  readonly labelMetrics: LabelMetrics;
  readonly labelPlans: ReadonlyMap<ChartAxisProps, CategoryLabelPlan>;
  readonly alignedAxis: ChartAxisProps | undefined;
}

export const DEFAULT_HEIGHT = 300;
export const DEFAULT_MARGIN: ChartMargin = {
  top: 24,
  right: 24,
  bottom: 32,
  left: 48,
};

/**
 * Fraction of the data range added above and below for charts with no bar
 * or area, so endpoints and curve overshoot don't touch the plot edges.
 */
const CONTINUOUS_HEADROOM = 0.08;
const BAND_PADDING = 0.2;
const HORIZONTAL_EDGE_SHARE = 0.25;
const VERTICAL_EDGE_SHARE = 0.3;
export const SIDE_LABEL_STEP = 18;
const DEFAULT_MAX_LABEL_LINES = 2;
const NICE_COUNT = 10;
const DEFAULT_DOT_RADIUS = 4;
const LINE_DOT_RADIUS = 3;
const BAR_GUTTER = 0.05;
const DEFAULT_BAR_RADIUS = 4;
const REFERENCE_COLOR: string = colorVars["--color-border-emphasized"];
const ERROR_BAR_COLOR: string = colorVars["--color-text-primary"];
// Astryx's `annotationLabel.tsx`: the badge's height, and its width estimated
// from the label's length.
export const BADGE_HEIGHT = 14;
const LABEL_CHAR_WIDTH = 6.5;
const LABEL_PAD = 12;

const CURVES = {
  linear: curveLinear,
  monotone: curveMonotoneX,
  natural: curveNatural,
  step: curveStep,
} as const;

/** A point draws only where both of its coordinates are finite. */
export const isDrawn = (point: ChartPoint) =>
  Number.isFinite(point.x) && Number.isFinite(point.y);

/** `d3-shape`'s line through the drawn points, as Astryx's `linePath`. */
const linePath = (points: readonly ChartPoint[], curve: Curve) =>
  line<ChartPoint>()
    .defined(isDrawn)
    .x((point) => point.x)
    .y((point) => point.y)
    .curve(CURVES[curve])(points) ?? "";

const isAreaDrawn = (point: ChartPoint) =>
  isDrawn(point) && Number.isFinite(point.y0);

/** `d3-shape`'s area and its top edge, as Astryx's `area` mark draws them. */
const areaPaths = (points: readonly ChartPoint[], curve: Curve) => ({
  area:
    d3Area<ChartPoint>()
      .defined(isAreaDrawn)
      .x((point) => point.x)
      .y0((point) => point.y0)
      .y1((point) => point.y)
      .curve(CURVES[curve])(points) ?? "",
  path:
    line<ChartPoint>()
      .defined(isAreaDrawn)
      .x((point) => point.x)
      .y((point) => point.y)
      .curve(CURVES[curve])(points) ?? "",
});

/** A path `d` from numbers, each written as `String` writes it, as React does. */
const pathD = (strings: TemplateStringsArray, ...values: readonly number[]) =>
  String.raw({ raw: strings }, ...values.map(String));

/**
 * Astryx's `roundedTopRect` and `roundedBottomRect`: a bar whose two corners
 * away from its baseline round by `radius`, clamped to half its width and
 * height.
 */
const barPath = (point: ChartPoint, width: number, radius: number) => {
  const x = point.x - width / 2;
  const y = Math.min(point.y, point.y0);
  const h = Math.max(0, Math.abs(point.y0 - point.y));
  const r = Math.min(radius, width / 2, h / 2);
  const bottom = y + h;
  const right = x + width;
  if (point.y <= point.y0)
    return r > 0
      ? pathD`M${x},${bottom}V${y + r}Q${x},${y} ${x + r},${y}H${right - r}Q${right},${y} ${right},${y + r}V${bottom}Z`
      : pathD`M${x},${bottom}V${y}H${right}V${bottom}Z`;
  return r > 0
    ? pathD`M${x},${y}V${bottom - r}Q${x},${bottom} ${x + r},${bottom}H${right - r}Q${right},${bottom} ${right},${bottom - r}V${y}Z`
    : pathD`M${x},${y}V${bottom}H${right}V${y}Z`;
};

const finiteOr = (value: number, fallback: number) =>
  Number.isFinite(value) ? value : fallback;

const isFiniteDomain = (
  domain: readonly [number, number] | undefined,
): domain is readonly [number, number] =>
  domain !== undefined &&
  Number.isFinite(domain[0]) &&
  Number.isFinite(domain[1]);

/** `d3-scale`'s two-stop linear map, with its interpolation order. */
const linearScale = (
  domain: readonly [number, number],
  range: readonly [number, number],
): LinearScale => {
  const [d0, d1] = domain;
  const [from, fromRange, to, toRange] =
    d1 < d0 ? [d1, range[1], d0, range[0]] : [d0, range[0], d1, range[1]];
  const span = to - from;
  const constant = Number.isNaN(span) ? Number.NaN : 0.5;
  return {
    _tag: "linear",
    domain,
    range,
    at: (value) => {
      if (Number.isNaN(value)) return Number.NaN;
      const t = span === 0 ? constant : (value - from) / span;
      return fromRange * (1 - t) + toRange * t;
    },
    ticks: (count) => ticks(d0, d1, count),
  };
};

/** `d3-scale`'s `linear.nice()`: widens the domain to round tick steps. */
const nice = (domain: readonly [number, number]): readonly [number, number] => {
  const reversed = domain[1] < domain[0];
  let [start, stop] = reversed ? [domain[1], domain[0]] : domain;
  let previous: number | undefined;
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const step = tickIncrement(start, stop, NICE_COUNT);
    if (step === previous) return reversed ? [stop, start] : [start, stop];
    if (step > 0) {
      start = Math.floor(start / step) * step;
      stop = Math.ceil(stop / step) * step;
    } else if (step < 0) {
      start = Math.ceil(start * step) / step;
      stop = Math.floor(stop * step) / step;
    } else break;
    previous = step;
  }
  return domain;
};

/** `d3-scale`'s `scaleBand().padding(p)` over `[0, width]`. */
const bandScale = (
  values: readonly string[],
  width: number,
  padding: number,
): BandScale => {
  const domain = [...new Set(values)];
  const count = domain.length;
  const step = width / Math.max(1, count - padding + padding * 2);
  const start = (width - step * (count - padding)) * 0.5;
  const index = new Map(domain.map((value, i) => [value, i]));
  return {
    _tag: "band",
    domain,
    step,
    bandwidth: step * (1 - padding),
    at: (value) => {
      const i = index.get(value);
      return i === undefined ? undefined : start + step * i;
    },
  };
};

/**
 * The finite extent of a numeric column. An empty or all-equal extent
 * widens, so the scale never collapses onto one pixel.
 */
const finiteExtent = (
  values: readonly ChartValue[],
  seed: readonly [number, number] = [
    Number.POSITIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
  ],
): [number, number] => {
  let [lo, hi] = seed;
  for (const value of values) {
    if (typeof value === "number" && Number.isFinite(value)) {
      lo = Math.min(lo, value);
      hi = Math.max(hi, value);
    }
  }
  if (!Number.isFinite(lo) || !Number.isFinite(hi)) return [0, 1];
  if (lo === hi) {
    const pad = Math.abs(lo) * 0.5 || 1;
    return [lo - pad, hi + pad];
  }
  return [lo, hi];
};

const isStackable = (
  mark: Mark,
): mark is Extract<Mark, { readonly stack?: unknown }> =>
  mark._tag === "area" || mark._tag === "bar";

/** A mark's stack. An empty name stacks nothing, as in Astryx. */
const stackOf = (mark: Mark) =>
  isStackable(mark) && mark.stack !== "" ? mark.stack : undefined;

const dotRadius = (mark: DotMark | DotGLMark | DotGLInteractiveMark) =>
  mark._tag === "dot"
    ? Math.max(
        0,
        finiteOr(mark.radius ?? DEFAULT_DOT_RADIUS, DEFAULT_DOT_RADIUS),
      )
    : Math.max(0, finiteOr(mark.size ?? 6, 6)) / 2;

/** How far a mark draws past its x, so the linear range insets by it. */
const xOverhang = (mark: Mark) => {
  if (mark._tag === "dot") return dotRadius(mark);
  if (mark._tag === "line" && mark.dots === true) return LINE_DOT_RADIUS;
  return 0;
};

const isFiniteNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

const domainHintOf = (mark: Mark) => {
  if (mark._tag !== "referenceLine") return undefined;
  const [axis, a, b] =
    mark.y === undefined
      ? (["x", mark.x, mark.x2] as const)
      : (["y", mark.y, mark.y2] as const);
  if (!isFiniteNumber(a)) return undefined;
  const end = isFiniteNumber(b) ? b : a;
  return { axis, lo: Math.min(a, end), hi: Math.max(a, end) };
};

const hintExtent = (
  series: readonly Mark[],
  axis: "x" | "y",
): readonly [number, number] => {
  let lo = Number.POSITIVE_INFINITY;
  let hi = Number.NEGATIVE_INFINITY;
  for (const mark of series) {
    const hint = domainHintOf(mark);
    if (hint?.axis === axis) {
      lo = Math.min(lo, hint.lo);
      hi = Math.max(hi, hint.hi);
    }
  }
  return [lo, hi];
};

const dataKeysOf = (mark: Mark): readonly string[] => {
  if (mark._tag === "referenceLine") return [];
  if (mark._tag === "errorBar") return [mark.high, mark.low];
  if (mark._tag === "band") return [mark.upper, mark.lower];
  if (mark._tag === "heatmapGL") return [];
  return isPrimaryMark(mark) ? primaryDataKeys(mark) : [mark.key];
};

const xScaleOf = (
  input: LayoutInput,
  plotWidth: number,
  isMeasured: boolean,
  heatmapDomain: readonly string[] | undefined,
): XScale => {
  if (heatmapDomain !== undefined)
    return bandScale(heatmapDomain, plotWidth, 0);
  const values = input.data.map((row) => row[input.xKey]);
  const primary = input.series.filter(isPrimaryMark);
  const streams =
    primary.length > 0 && primary.every((mark) => mark._tag === "streamGL");
  const isNumeric =
    streams ||
    (values.length > 0 && values.every((value) => typeof value === "number"));
  const isCategorical = values.some(
    (value) => typeof value === "string" && Number.isNaN(Number(value)),
  );
  // An inset in pixels has no meaning in fractions of the plot, so the first
  // paint has none.
  const inset = isMeasured
    ? Math.min(plotWidth / 2, Math.max(0, ...input.series.map(xOverhang)))
    : 0;
  const range = [inset, plotWidth - inset] as const;
  if (isFiniteDomain(input.xDomain) && (streams || !isCategorical))
    return linearScale(input.xDomain, range);
  if (isNumeric)
    return linearScale(
      nice(finiteExtent(values, hintExtent(input.series, "x"))),
      range,
    );
  return bandScale(values.map(String), plotWidth, BAND_PADDING);
};

/** The y domain: explicit, or from every series' values and `yBaseline`. */
const yDomainOf = (
  input: LayoutInput,
  stacks: ReadonlyMap<string, readonly string[]>,
): { readonly domain: readonly [number, number]; readonly isNice: boolean } => {
  if (isFiniteDomain(input.yDomain))
    return { domain: input.yDomain, isNice: false };
  let [lo, hi] = hintExtent(input.series, "y");
  const include = (value: number) => {
    lo = Math.min(lo, value);
    hi = Math.max(hi, value);
  };
  // A stack spans every running total of its layers, from 0.
  for (const keys of stacks.values()) {
    for (const row of input.data) {
      let total = 0;
      include(total);
      for (const key of keys) {
        const value = row[key];
        if (typeof value === "number" && Number.isFinite(value)) {
          total += value;
          include(total);
        }
      }
    }
  }
  const keys = new Set(
    input.series.flatMap((mark) =>
      stackOf(mark) === undefined ? dataKeysOf(mark) : [],
    ),
  );
  for (const row of input.data)
    for (const key of keys) {
      const value = row[key];
      if (typeof value === "number" && Number.isFinite(value)) include(value);
    }
  if (!Number.isFinite(lo) || !Number.isFinite(hi)) [lo, hi] = [0, 1];
  if (lo === hi) {
    const pad = Math.abs(lo) * 0.5 || 1;
    [lo, hi] = [lo - pad, hi + pad];
  }
  const baseline = input.yBaseline ?? "auto";
  if (baseline === "zero") {
    const extent = Math.max(Math.abs(lo), Math.abs(hi));
    return { domain: [-extent, extent], isNice: true };
  }
  if (baseline === "data") return { domain: [lo, hi], isNice: true };
  const includesZero = input.series.some(
    (mark) => mark._tag === "area" || mark._tag === "bar",
  );
  if (includesZero)
    return { domain: [Math.min(lo, 0), Math.max(hi, 0)], isNice: true };
  const pad = (hi - lo || 1) * CONTINUOUS_HEADROOM;
  return { domain: [lo - pad, hi + pad], isNice: true };
};

const isMissingX = (raw: unknown) =>
  raw === null ||
  raw === undefined ||
  typeof raw === "boolean" ||
  (typeof raw === "string" && raw.trim() === "");

const xOf = (row: ChartRow, xKey: string, x: XScale) => {
  const raw = row[xKey];
  if (x._tag === "band") return (x.at(String(raw)) ?? 0) + x.bandwidth / 2;
  if (isMissingX(raw)) return Number.NaN;
  const value = typeof raw === "number" ? raw : Number(raw);
  return Number.isFinite(value) ? x.at(value) : Number.NaN;
};

const valueOf = (row: ChartRow, key: string) => {
  const raw = row[key];
  return typeof raw === "number" && Number.isFinite(raw) ? raw : Number.NaN;
};

const clamp = (value: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(value, hi));

const labelWidth = (label: string | undefined) =>
  label === undefined || label === ""
    ? 0
    : label.length * LABEL_CHAR_WIDTH + LABEL_PAD;

const domainBounds = ([a, b]: readonly [number, number]) =>
  a <= b ? ([a, b] as const) : ([b, a] as const);

const inBounds = (value: number, [lo, hi]: readonly [number, number]) =>
  value >= lo && value <= hi;

const BADGE_INSET = 2;

/**
 * Where a badge `width` pixels wide may start: `start` pixels from the plot's
 * start up to `end` pixels before its end.
 */
export const badgeBounds = (width: number) => ({
  start: BADGE_INSET,
  end: width + BADGE_INSET,
});

/** A badge's left edge in pixels, on a plot `plotWidth` pixels wide. */
export const badgeX = (badge: AnnotationBadge, plotWidth: number) => {
  const { start, end } = badgeBounds(badge.width);
  return clamp(badge.anchor + badge.shift, start, plotWidth - end);
};

const visibleRange = (
  lo: number,
  hi: number,
  [min, max]: readonly [number, number],
): readonly [number, number] | undefined => {
  const visibleLo = Math.max(lo, min);
  const visibleHi = Math.min(hi, max);
  return visibleHi < visibleLo || (lo < hi && visibleHi === visibleLo)
    ? undefined
    : [visibleLo, visibleHi];
};

const xExtent = (
  value: number | string,
  x: XScale,
): readonly [number, number] | undefined => {
  if (x._tag === "band") {
    const start = typeof value === "string" ? x.at(value) : undefined;
    if (start === undefined) return undefined;
    const center = start + x.bandwidth / 2;
    return [center - x.step / 2, center + x.step / 2];
  }
  if (!isFiniteNumber(value)) return undefined;
  const at = x.at(value);
  return Number.isFinite(at) ? [at, at] : undefined;
};

type ReferenceGeometry = Pick<
  Extract<SeriesLayout, { readonly _tag: "referenceLine" }>,
  "band" | "lines" | "badge"
>;

const NO_REFERENCE: ReferenceGeometry = {
  band: undefined,
  lines: [],
  badge: undefined,
};

const referenceGeometry = (
  mark: ReferenceLineMark,
  x: XScale,
  y: LinearScale,
  width: number,
  height: number,
  isMeasured: boolean,
): ReferenceGeometry => {
  const { label } = mark;
  const textWidth = labelWidth(label);
  const limits = badgeBounds(textWidth);
  const position = mark.labelPosition ?? "end";
  const badgeAt = (anchor: number, shift: number, topY: number) =>
    label !== undefined && label !== ""
      ? { anchor, shift, topY, width: textWidth, text: label }
      : undefined;
  const across = (at: number): Segment => ({
    x1: 0,
    y1: at,
    x2: width,
    y2: at,
  });
  const down = (at: number): Segment => ({ x1: at, y1: 0, x2: at, y2: height });

  if (mark.y !== undefined) {
    const py = y.at(mark.y);
    if (!Number.isFinite(py)) return NO_REFERENCE;
    const bounds = domainBounds(y.domain);
    const topY = clamp(py - BADGE_HEIGHT / 2, 0, height - BADGE_HEIGHT);
    const badge =
      position === "end"
        ? badgeAt(width, -limits.end, topY)
        : badgeAt(0, limits.start, topY);
    if (isFiniteNumber(mark.y2)) {
      const lo = Math.min(mark.y, mark.y2);
      const hi = Math.max(mark.y, mark.y2);
      const visible = visibleRange(lo, hi, bounds);
      if (visible === undefined) return NO_REFERENCE;
      const [visibleLo, visibleHi] = visible;
      const top = Math.min(y.at(visibleLo), y.at(visibleHi));
      const bottom = Math.max(y.at(visibleLo), y.at(visibleHi));
      return {
        band: { x: 0, y: top, width, height: bottom - top },
        lines: [mark.y, mark.y2]
          .filter((value) => inBounds(value, bounds))
          .map((value) => across(y.at(value))),
        badge,
      };
    }
    return inBounds(mark.y, bounds)
      ? { band: undefined, lines: [across(py)], badge }
      : NO_REFERENCE;
  }

  const from = xExtent(mark.x, x);
  if (from === undefined) return NO_REFERENCE;
  const to = mark.x2 === undefined ? undefined : xExtent(mark.x2, x);
  const topY = clamp(
    position === "end" ? 4 : height - BADGE_HEIGHT - 4,
    0,
    height - BADGE_HEIGHT,
  );
  const span = (() => {
    if (x._tag === "band") {
      const center = (from[0] + from[1]) / 2;
      const start = to === undefined ? center : Math.min(from[0], to[0]);
      const end = to === undefined ? center : Math.max(from[1], to[1]);
      return { start, end, edges: [start, end] };
    }
    const bounds = domainBounds(x.domain);
    const a = mark.x;
    const b = to === undefined ? a : mark.x2;
    if (typeof a !== "number" || typeof b !== "number") return undefined;
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    const visible = visibleRange(lo, hi, bounds);
    if (visible === undefined) return undefined;
    const [visibleLo, visibleHi] = visible;
    return {
      start: Math.min(x.at(visibleLo), x.at(visibleHi)),
      end: Math.max(x.at(visibleLo), x.at(visibleHi)),
      edges: [lo, hi]
        .filter((value) => inBounds(value, bounds))
        .map((value) => x.at(value)),
    };
  })();
  if (span === undefined) return NO_REFERENCE;
  const { start, end, edges } = span;
  if (end > start) {
    const visibleStart = Math.max(start, 0);
    const visibleEnd = Math.min(end, width);
    if (visibleEnd <= visibleStart) return NO_REFERENCE;
    const fitsWidthOnceMeasured =
      !isMeasured || width - limits.end >= limits.start;
    const badgeFits = fitsWidthOnceMeasured && height >= BADGE_HEIGHT;
    return {
      band: {
        x: visibleStart,
        y: 0,
        width: visibleEnd - visibleStart,
        height,
      },
      lines: edges.filter((edge) => edge >= 0 && edge <= width).map(down),
      badge: badgeFits
        ? badgeAt((visibleStart + visibleEnd) / 2, -textWidth / 2, topY)
        : undefined,
    };
  }
  const px = (start + end) / 2;
  return {
    band: undefined,
    lines: [down(px)],
    badge: badgeAt(px, -textWidth / 2, topY),
  };
};

export const UNMEASURED_TEXT: TextMeasure = {
  metrics: DEFAULT_LABEL_METRICS,
  leftAxisWidth: null,
};

export const truncateTick = (text: string, axis: ChartAxisProps) => {
  if (axis.truncate === undefined || axis.truncate === 0) return text;
  const cut = truncateCharacters(text, axis.truncate, "");
  return cut === text ? text : `${cut}…`;
};

export const tickText = (
  value: number | string,
  axis: ChartAxisProps,
  calendar?: string,
) => truncateTick(formatValueText(value, axis.formatTick, calendar), axis);

const alignedAxisOf = (
  input: LayoutInput,
  [lo, hi]: readonly [number, number],
  shortestPlot: number,
) => {
  const left = input.axes?.find(({ position }) => position === "left");
  if (
    left === undefined ||
    input.alignsLabelsWithHeading !== true ||
    input.leftAxisTitle?.trim() ||
    input.margin?.left !== undefined
  )
    return undefined;
  const tickCount = ticks(lo, hi, safeTickCount(left.tickCount)).length;
  const alwaysDrawsSameTicks =
    left.maxTicks !== undefined || tickCount * SIDE_LABEL_STEP <= shortestPlot;
  return alwaysDrawsSameTicks ? left : undefined;
};

/**
 * Lays out `input` for a chart `width` pixels wide, or for the first paint
 * when `width` is `null`.
 */
export const layout = (
  input: LayoutInput,
  width: number | null,
  measured?: TextMeasure,
): Layout => {
  const { metrics, leftAxisWidth } = measured ?? UNMEASURED_TEXT;
  const margin = {
    top: input.margin?.top ?? DEFAULT_MARGIN.top,
    right: input.margin?.right ?? DEFAULT_MARGIN.right,
    bottom: input.margin?.bottom ?? DEFAULT_MARGIN.bottom,
    left: input.margin?.left ?? DEFAULT_MARGIN.left,
  };
  const height = Math.max(0, finiteOr(input.height ?? DEFAULT_HEIGHT, 0));
  const { data, xKey, series, axes = [] } = input;

  // Each stack's layers by name, bottom first, and each bar group's slots.
  const stacks = new Map<string, string[]>();
  const groups = new Map<string, string[]>();
  for (const mark of series) {
    if (!isStackable(mark)) continue;
    const name = stackOf(mark);
    if (name !== undefined)
      stacks.set(name, [...(stacks.get(name) ?? []), mark.key]);
    if (mark._tag === "bar" && mark.group !== undefined && mark.group !== "") {
      const slots = groups.get(mark.group) ?? [];
      const slot = mark.stack ?? mark.key;
      if (!slots.includes(slot)) groups.set(mark.group, [...slots, slot]);
    }
  }

  const yDomain = yDomainOf(input, stacks);
  const domain = yDomain.isNice ? nice(yDomain.domain) : yDomain.domain;
  const roomCap = (edge: "top" | "bottom") =>
    axes.some(({ position }) => position === edge)
      ? Math.max(margin[edge], height * HORIZONTAL_EDGE_SHARE)
      : margin[edge];
  const heatmap = series.find((mark) => mark._tag === "heatmapGL");
  if (heatmap !== undefined) {
    const incompatible = series.find((mark) =>
      mark._tag === "heatmapGL"
        ? mark.yKey !== heatmap.yKey
        : mark._tag !== "referenceLine" || mark.y !== undefined,
    );
    if (incompatible !== undefined) {
      const name = "key" in incompatible ? incompatible.key : incompatible._tag;
      throw new Error(
        `Chart marks heatmapGL (${heatmap.key}) and ${incompatible._tag} (${name}) cannot share a y axis.`,
      );
    }
  }
  const bottomAllowance = input.bottomAxisTitle?.trim()
    ? AXIS_TITLE_ALLOWANCE
    : 0;
  const alignedAxis =
    heatmap === undefined
      ? alignedAxisOf(
          input,
          domain,
          height - roomCap("top") - roomCap("bottom") - bottomAllowance,
        )
      : undefined;
  if (alignedAxis !== undefined && leftAxisWidth !== null && width !== null) {
    margin.left = Math.min(
      leftAxisWidth,
      Math.max(margin.left, width * VERTICAL_EDGE_SHARE),
    );
  }
  if (input.leftAxisTitle?.trim()) margin.left += AXIS_TITLE_ALLOWANCE;
  const plotWidth =
    width === null
      ? 1
      : Math.max(0, finiteOr(width - margin.left - margin.right, 0));
  const bins =
    heatmap === undefined
      ? undefined
      : data.flatMap((row) => {
          const category = heatmapCategories(row, xKey, heatmap.yKey);
          return category === undefined ? [] : [category];
        });
  const x = xScaleOf(
    input,
    plotWidth,
    width !== null,
    bins?.map((bin) => bin.x),
  );

  const labelPlans = new Map<ChartAxisProps, CategoryLabelPlan>();
  if (x._tag === "band" && width !== null)
    for (const axis of axes) {
      const { position, maxLabelLines, maxTicks } = axis;
      if (position === "left" || position === "right") continue;
      const plan = planCategoryLabels({
        labels: x.domain.map((value) => ({
          text: tickText(value, axis, input.calendar),
          offset: (x.at(value) ?? 0) + x.bandwidth / 2,
        })),
        length: plotWidth,
        insetStart: margin.left,
        insetEnd: margin.right,
        roomCap: roomCap(position),
        maxLines: maxLabelLines ?? DEFAULT_MAX_LABEL_LINES,
        maxTicks,
        metrics,
      });
      labelPlans.set(axis, plan);
      margin[position] = Math.max(
        margin[position],
        Math.min(plan.room, roomCap(position)),
      );
    }
  margin.bottom += bottomAllowance;
  const plotHeight = Math.max(
    0,
    finiteOr(height - margin.top - margin.bottom, 0),
  );
  const y = linearScale(domain, [plotHeight, 0]);
  const yBand =
    bins === undefined
      ? undefined
      : bandScale(
          bins.map((bin) => bin.y),
          plotHeight,
          0,
        );

  const layers = new Map<string, readonly (readonly [number, number])[]>();
  for (const keys of stacks.values())
    for (const layer of stack<ChartRow>()
      .keys(keys)
      .order(stackOrderNone)
      .offset(stackOffsetNone)(data))
      layers.set(
        layer.key,
        layer.map(([y0, y1]) => [y0, y1] as const),
      );
  const tops = new Set([...stacks.values()].map((keys) => keys.at(-1)));
  const pointsOf = (
    mark: PrimaryMark,
    xAt: (row: ChartRow) => number,
  ): ChartPoint[] => {
    // An area or a bar takes the layer of its key, as Astryx's do.
    const layer = isStackable(mark) ? layers.get(mark.key) : undefined;
    return data.map((row, i) => {
      const offset = layer?.[i];
      return layer === undefined
        ? { x: xAt(row), y: y.at(valueOf(row, mark.key)), y0: y.at(0) }
        : {
            x: xAt(row),
            y: offset === undefined ? Number.NaN : y.at(offset[1]),
            y0: offset === undefined ? Number.NaN : y.at(offset[0]),
          };
    });
  };

  const xAtRow = (row: ChartRow) => xOf(row, xKey, x);

  const primaryLayout = (
    mark: PrimaryMark,
    color: string,
  ): PrimarySeriesLayout => {
    if (mark._tag === "candlestick") {
      const up = mark.upColor ?? colorVars["--color-success"];
      const down = mark.downColor ?? colorVars["--color-error"];
      const points = data.map((row): ChartPoint => ({
        x: xAtRow(row),
        y: y.at(valueOf(row, mark.close)),
        y0: y.at(0),
      }));
      const sorted = points
        .map(({ x }) => x)
        .filter(Number.isFinite)
        .toSorted((a, b) => a - b);
      let gap = Number.POSITIVE_INFINITY;
      for (const [i, value] of sorted.entries()) {
        const prior = sorted[i - 1];
        if (prior !== undefined && value > prior)
          gap = Math.min(gap, value - prior);
      }
      const slot =
        x._tag === "band"
          ? x.bandwidth
          : Number.isFinite(gap)
            ? gap
            : Math.min(plotWidth, 40);
      return {
        _tag: "candlestick",
        mark,
        points,
        color,
        bodyWidth: Math.max(width === null ? 0 : 1, slot * 0.6),
        candles: data.flatMap((row, i): Candle[] => {
          const px = points[i]?.x ?? Number.NaN;
          const open = valueOf(row, mark.open);
          const high = valueOf(row, mark.high);
          const low = valueOf(row, mark.low);
          const close = valueOf(row, mark.close);
          if (![px, open, high, low, close].every(Number.isFinite)) return [];
          return [
            {
              x: px,
              highY: y.at(high),
              lowY: y.at(low),
              bodyY: Math.min(y.at(open), y.at(close)),
              bodyHeight: Math.max(1, Math.abs(y.at(open) - y.at(close))),
              color: close >= open ? up : down,
            },
          ];
        }),
      };
    }
    if (mark._tag === "line") {
      const points = pointsOf(mark, xAtRow);
      return {
        _tag: "line",
        mark,
        points,
        color,
        path: linePath(points, mark.curve ?? "linear"),
      };
    }
    if (mark._tag === "area") {
      const points = pointsOf(mark, xAtRow);
      return {
        _tag: "area",
        mark,
        points,
        color,
        ...areaPaths(points, mark.curve ?? "linear"),
      };
    }
    if (mark._tag === "bar") {
      const isTopOfStack = stackOf(mark) === undefined || tops.has(mark.key);
      if (x._tag !== "band")
        return {
          _tag: "bar",
          mark,
          points: [],
          color,
          barWidth: 0,
          isTopOfStack,
          bars: [],
        };
      const slots =
        mark.group === undefined ? undefined : groups.get(mark.group);
      const gutter = x.bandwidth * BAR_GUTTER;
      const barWidth =
        slots === undefined
          ? x.bandwidth
          : Math.max(
              0,
              (x.bandwidth - gutter * (slots.length - 1)) / slots.length,
            );
      const barOffset =
        slots === undefined
          ? 0
          : slots.indexOf(mark.stack ?? mark.key) * (barWidth + gutter);
      const points = pointsOf(mark, (row) => {
        const start = x.at(String(row[xKey]));
        return start === undefined
          ? Number.NaN
          : start + barOffset + barWidth / 2;
      });
      const radius = isTopOfStack
        ? Math.max(
            0,
            finiteOr(mark.radius ?? DEFAULT_BAR_RADIUS, DEFAULT_BAR_RADIUS),
          )
        : 0;
      return {
        _tag: "bar",
        mark,
        points,
        color,
        barWidth,
        isTopOfStack,
        bars:
          barWidth > 0
            ? points.flatMap((point, i) =>
                isAreaDrawn(point)
                  ? [{ index: i, d: barPath(point, barWidth, radius) }]
                  : [],
              )
            : [],
      };
    }
    if (mark._tag === "heatmapGL") {
      return {
        _tag: "heatmapGL",
        mark,
        color,
        points: [],
        cells:
          x._tag === "band" && yBand !== undefined
            ? heatmapCells(data, mark, xKey, x, yBand)
            : [],
      };
    }
    if (mark._tag === "streamGL") {
      const points =
        x._tag === "linear"
          ? pointsOf(mark, (row) => {
              const value = row[xKey];
              return isFiniteNumber(value) ? x.at(value) : Number.NaN;
            })
          : [];
      return {
        _tag: "streamGL",
        mark,
        color,
        points,
        samples: streamSamples(
          points,
          Math.max(0, Math.floor(finiteOr(mark.bufferSize ?? 500, 500))),
        ),
      };
    }
    const points = pointsOf(mark, xAtRow);
    const radius = dotRadius(mark);
    return {
      _tag: "dot",
      mark,
      color,
      radius,
      points:
        mark._tag === "dot" && mark.dodge === true && width !== null
          ? dodge(points, radius)
          : points,
    };
  };

  const colors = seriesColors(
    series.filter(isPrimaryMark).map((mark) => mark.color),
  );
  let slot = 0;
  const laidOut = series.map((mark) => {
    if (!isPrimaryMark(mark)) return { _tag: "utility", mark } as const;
    const color = colors[slot] ?? "";
    slot += 1;
    return { _tag: "primary", series: primaryLayout(mark, color) } as const;
  });
  const primary = laidOut.flatMap((entry) =>
    entry._tag === "primary" ? [entry.series] : [],
  );
  const followed = (tag: "line" | "bar", key: string | undefined) =>
    key === undefined
      ? undefined
      : primary.find((own) => own._tag === tag && own.mark.key === key);
  const boundsOf = (upper: string, lower: string) =>
    data.map((row): ChartPoint => ({
      x: xAtRow(row),
      y: y.at(valueOf(row, upper)),
      y0: y.at(valueOf(row, lower)),
    }));

  const utilityLayout = (mark: UtilityMark): SeriesLayout => {
    if (mark._tag === "trendLine") {
      const points = data
        .map((row): ChartPoint => ({
          x: xAtRow(row),
          y: y.at(valueOf(row, mark.key)),
          y0: y.at(0),
        }))
        .filter(isDrawn);
      const strokeWidth = Math.max(0, finiteOr(mark.strokeWidth ?? 1.5, 1.5));
      const text = mark.label;
      const badgeWidth = labelWidth(text);
      const anchor =
        text &&
        strokeWidth > 0 &&
        points.length > 1 &&
        width !== null &&
        badgeWidth + 2 * BADGE_INSET <= plotWidth &&
        BADGE_HEIGHT <= plotHeight
          ? points.findLast(
              ({ x, y }) =>
                x >= 0 && x <= plotWidth && y >= 0 && y <= plotHeight,
            )
          : undefined;
      return {
        _tag: "trendLine",
        mark,
        points: [],
        color: mark.color ?? colorVars["--color-text-secondary"],
        path: linePath(points, mark.curve ?? "linear"),
        strokeWidth,
        badge:
          anchor === undefined || text === undefined
            ? undefined
            : {
                anchor: anchor.x,
                shift: -badgeWidth,
                topY: clamp(
                  anchor.y - BADGE_HEIGHT - 4,
                  0,
                  plotHeight - BADGE_HEIGHT,
                ),
                width: badgeWidth,
                text,
              },
      };
    }
    if (mark._tag === "referenceLine")
      return {
        _tag: "referenceLine",
        mark,
        points: [],
        color: mark.color ?? REFERENCE_COLOR,
        ...referenceGeometry(mark, x, y, plotWidth, plotHeight, width !== null),
      };
    if (mark._tag === "errorBar") {
      const points = boundsOf(mark.high, mark.low);
      const bars = followed("bar", mark.series)?.points ?? [];
      return {
        _tag: "errorBar",
        mark,
        points,
        color: mark.color ?? ERROR_BAR_COLOR,
        whiskers:
          bars.length === 0
            ? points
            : points.map((point, i) => ({
                ...point,
                x: bars[i]?.x ?? point.x,
              })),
      };
    }
    const points = boundsOf(mark.upper, mark.lower);
    const color =
      mark.series === undefined
        ? (mark.color ?? DEFAULT_SERIES_COLOR)
        : (followed("line", mark.series)?.color ?? DEFAULT_SERIES_COLOR);
    return {
      _tag: "band",
      mark,
      points,
      color,
      area: areaPaths(points, "linear").area,
    };
  };

  return {
    width,
    height,
    margin,
    plotWidth,
    plotHeight,
    x,
    y,
    ...(yBand === undefined ? {} : { yBand }),
    labelMetrics: metrics,
    calendar: input.calendar ?? "gregory",
    labelPlans,
    alignedAxis,
    series: laidOut.map((entry) =>
      entry._tag === "primary" ? entry.series : utilityLayout(entry.mark),
    ),
  };
};

/**
 * Spreads dots that share an x side by side, centered on it, as Astryx's
 * `dot({dodge: true})` does. Spacing is in pixels, so the first paint skips it.
 */
const dodge = (points: readonly ChartPoint[], radius: number): ChartPoint[] => {
  const columns = new Map<number, number[]>();
  points.forEach((point, i) => {
    if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) return;
    const column = Math.round(point.x);
    columns.set(column, [...(columns.get(column) ?? []), i]);
  });
  const shift = new Map<number, number>();
  const spacing = radius * 2 + 1;
  for (const indexes of columns.values()) {
    if (indexes.length < 2) continue;
    const mid = (indexes.length - 1) / 2;
    indexes.forEach((index, slot) => shift.set(index, (slot - mid) * spacing));
  }
  return points.map((point, i) => ({
    ...point,
    x: point.x + (shift.get(i) ?? 0),
  }));
};

/**
 * The stretch of the plot's x where one series' point at one row is the
 * nearest point, in plot units.
 */
export interface HoverColumn {
  readonly index: number;
  readonly series: number;
  readonly x0: number;
  readonly x1: number;
}

/**
 * Splits the plot's width into columns, one per point that is nearer than
 * any other to every x in it, as Astryx's `Chart` picks the point under the
 * pointer: the nearest x across every series, the first series and row
 * winning a tie. Each boundary is the midpoint between two points.
 */
export const hoverColumns = (plot: Layout): readonly HoverColumn[] => {
  const hits = plot.series
    .flatMap((series, s) =>
      series._tag === "streamGL"
        ? series.samples.map((index) => ({
            index,
            series: s,
            x: series.points[index]?.x ?? NaN,
          }))
        : series.points.map((point, index) => ({
            index,
            series: s,
            x: point.x,
          })),
    )
    .filter((hit) => Number.isFinite(hit.x))
    .toSorted((a, b) => a.x - b.x);
  const nearest = hits.filter((hit, i) => hit.x !== hits[i - 1]?.x);
  return nearest.flatMap((hit, i) => {
    const before = nearest[i - 1];
    const after = nearest[i + 1];
    const x0 = before === undefined ? 0 : Math.max(0, (before.x + hit.x) / 2);
    const x1 =
      after === undefined
        ? plot.plotWidth
        : Math.min(plot.plotWidth, (hit.x + after.x) / 2);
    return x1 > x0 ? [{ index: hit.index, series: hit.series, x0, x1 }] : [];
  });
};

/** Which point is active: a row, as hover picks it, or one dot in point mode. */
export const ChartTarget = Schema.Struct({
  index: Schema.Int,
  series: Schema.Int,
  mode: Schema.Literals(["row", "point", "cell"]),
});
export type ChartTarget = typeof ChartTarget.Type;

/** How far past a dot's radius the pointer still picks it, in pixels. */
const POINT_REACH_PADDING = 8;

/**
 * Whether the pointer picks single dots, Astryx's point mode: the chart is
 * measured, so its units are pixels, it has a primary series, and every
 * primary series is a dot.
 */
export const isPointMode = (plot: Layout) => {
  const primary = plot.series.filter(isPrimarySeries);
  return (
    plot.width !== null &&
    primary.length > 0 &&
    primary.every(({ _tag }) => _tag === "dot")
  );
};

/** A dot the pointer can pick, its center and radius in plot pixels. */
export interface EligibleDot {
  readonly index: number;
  readonly series: number;
  readonly x: number;
  readonly y: number;
  readonly radius: number;
}

/**
 * Each dot the pointer can pick, in paint order, as Astryx's
 * `collectEligibleDots`: its center is finite, its radius positive, and its
 * disc overlaps the plot by more than an edge.
 */
export const eligibleDots = (plot: Layout): readonly EligibleDot[] =>
  plot.series.flatMap((series, s) => {
    if (series._tag !== "dot") return [];
    const { radius } = series;
    if (!Number.isFinite(radius) || radius <= 0) return [];
    if (!(plot.plotWidth > 0) || !(plot.plotHeight > 0)) return [];
    return series.points.flatMap((point, index) => {
      if (!isDrawn(point)) return [];
      const dx = point.x - clamp(point.x, 0, plot.plotWidth);
      const dy = point.y - clamp(point.y, 0, plot.plotHeight);
      return dx * dx + dy * dy < radius * radius
        ? [{ index, series: s, x: point.x, y: point.y, radius }]
        : [];
    });
  });

/**
 * What a pointer reports, as Astryx reads it: where it is, in plot pixels,
 * and its type, buttons and pressure, which tell a hovering pen from one in
 * contact.
 */
export interface PointerInput {
  readonly x: number;
  readonly y: number;
  readonly pointerType: string;
  readonly buttons: number;
  readonly pressure: number;
}

/**
 * Whether the pointer hovers, as Astryx's `ChartTooltip` decides: a mouse, or
 * a pen whose tip and eraser (buttons 1 and 32) are up, with no pressure
 * while no button is down.
 */
const isHovering = ({ pointerType, buttons, pressure }: PointerInput) =>
  pointerType === "mouse" ||
  (pointerType === "pen" &&
    (buttons & 33) === 0 &&
    !(buttons === 0 && pressure > 0));

/** The row of the hover column that holds `x`. */
export const rowAt = (
  columns: readonly HoverColumn[],
  x: number,
): ChartTarget | null => {
  const column = columns.find(({ x1 }) => x < x1) ?? columns.at(-1);
  return column === undefined
    ? null
    : { index: column.index, series: column.series, mode: "row" };
};

/**
 * The point a pointer picks in point mode, as Astryx's `ChartTooltip` and
 * `pointPick.ts` do: a hovering mouse or pen picks the nearest of `dots`
 * whose radius plus 8px reaches it, the later-painted on a tie, and nothing
 * beyond every reach; a touch or a pen in contact picks the row of the
 * column under it.
 */
export const pickPoint = (
  dots: readonly EligibleDot[],
  columns: readonly HoverColumn[],
  input: PointerInput,
): ChartTarget | null => {
  if (!isHovering(input)) return rowAt(columns, input.x);
  let picked: EligibleDot | undefined;
  let nearest = Number.POSITIVE_INFINITY;
  for (const dot of dots) {
    const distance = (dot.x - input.x) ** 2 + (dot.y - input.y) ** 2;
    if (
      distance <= (dot.radius + POINT_REACH_PADDING) ** 2 &&
      distance <= nearest
    ) {
      picked = dot;
      nearest = distance;
    }
  }
  return picked === undefined
    ? null
    : { index: picked.index, series: picked.series, mode: "point" };
};

export const chartCells = (plot: Layout) =>
  plot.series.flatMap((series, index) =>
    series._tag === "heatmapGL"
      ? series.cells.map((cell) => ({ ...cell, series: index }))
      : [],
  );

/**
 * The points the keyboard steps through, in order: in point mode each dot the
 * pointer can pick, by x and then paint order; a heatmap's cells, row by row;
 * and otherwise each hover column's point, left to right.
 */
export const chartTargets = (
  plot: Layout,
  dots = eligibleDots(plot),
  columns = hoverColumns(plot),
  cells = chartCells(plot),
): readonly ChartTarget[] => {
  if (plot.yBand !== undefined)
    return cells
      .toSorted((a, b) => a.y - b.y || a.x - b.x)
      .map(({ index, series }) => ({ index, series, mode: "cell" }));
  return isPointMode(plot)
    ? dots
        .toSorted((a, b) => a.x - b.x)
        .map(({ index, series }) => ({ index, series, mode: "point" }))
    : columns.map(({ index, series }) => ({ index, series, mode: "row" }));
};
