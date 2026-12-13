// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's chart layout, from `@astryxdesign/charts` 0.7.24-canary.ge73b067
 * `layout.ts` and each mark's `resolve`: the shared x and y scales, the y
 * domain policy, stacking, bar grouping, and one point per series per row.
 * Pure, with no Effect UI.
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
 * Left out: the categorical y band scale (`yBandKey`), which only the
 * heatmap uses.
 */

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

import { seriesColors } from "./chartColors.ts";
import type {
  AreaMark,
  BarMark,
  Curve,
  DotMark,
  LineMark,
  Mark,
} from "./chartMarks.ts";

/** One row of chart data: the x field and each series' field. */
export const ChartRow = Schema.Record(
  Schema.String,
  Schema.NullOr(Schema.Union([Schema.Number, Schema.String])),
);
export type ChartRow = typeof ChartRow.Type;

/** How the y domain is derived when `yDomain` is not set. Default `auto`. */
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
  readonly data: readonly ChartRow[];
  readonly xKey: string;
  readonly series: readonly Mark[];
  readonly height?: number | undefined;
  readonly margin?: ChartMarginInput | undefined;
  readonly yBaseline?: YBaseline | undefined;
  readonly yDomain?: readonly [number, number] | undefined;
  readonly xDomain?: readonly [number, number] | undefined;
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
      readonly mark: DotMark;
      readonly points: readonly ChartPoint[];
      readonly color: string;
      readonly radius: number;
    };

export interface Layout {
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
  readonly series: readonly SeriesLayout[];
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
const NICE_COUNT = 10;
const DEFAULT_DOT_RADIUS = 4;
const LINE_DOT_RADIUS = 3;
const BAR_GUTTER = 0.05;
const DEFAULT_BAR_RADIUS = 4;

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
const finiteExtent = (values: readonly number[]): [number, number] => {
  let lo = Number.POSITIVE_INFINITY;
  let hi = Number.NEGATIVE_INFINITY;
  for (const value of values) {
    if (Number.isFinite(value)) {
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

const dotRadius = (mark: DotMark) =>
  Math.max(0, finiteOr(mark.radius ?? DEFAULT_DOT_RADIUS, DEFAULT_DOT_RADIUS));

/** How far a mark draws past its x, so the linear range insets by it. */
const xOverhang = (mark: Mark) => {
  if (mark._tag === "dot") return dotRadius(mark);
  if (mark._tag === "line" && mark.dots === true) return LINE_DOT_RADIUS;
  return 0;
};

const xScaleOf = (
  input: LayoutInput,
  plotWidth: number,
  isMeasured: boolean,
): XScale => {
  const values = input.data.map((row) => row[input.xKey]);
  const isNumeric =
    values.length > 0 && values.every((value) => typeof value === "number");
  const isCategorical = values.some(
    (value) => typeof value === "string" && Number.isNaN(Number(value)),
  );
  // An inset in pixels has no meaning in fractions of the plot, so the first
  // paint has none.
  const inset = isMeasured
    ? Math.min(plotWidth / 2, Math.max(0, ...input.series.map(xOverhang)))
    : 0;
  const range = [inset, plotWidth - inset] as const;
  if (isFiniteDomain(input.xDomain) && !isCategorical)
    return linearScale(input.xDomain, range);
  if (isNumeric) return linearScale(nice(finiteExtent(values)), range);
  return bandScale(values.map(String), plotWidth, BAND_PADDING);
};

/** The y domain: explicit, or from every series' values and `yBaseline`. */
const yDomainOf = (
  input: LayoutInput,
  stacks: ReadonlyMap<string, readonly string[]>,
): { readonly domain: readonly [number, number]; readonly isNice: boolean } => {
  if (isFiniteDomain(input.yDomain))
    return { domain: input.yDomain, isNice: false };
  let lo = Number.POSITIVE_INFINITY;
  let hi = Number.NEGATIVE_INFINITY;
  const include = (value: number) => {
    lo = Math.min(lo, value);
    hi = Math.max(hi, value);
  };
  // A stack spans every running total of its layers, from 0.
  const stacked = new Set<string>();
  for (const keys of stacks.values()) {
    for (const key of keys) stacked.add(key);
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
  const keys = new Set(input.series.map((mark) => mark.key));
  for (const row of input.data)
    for (const key of keys) {
      const value = row[key];
      if (
        !stacked.has(key) &&
        typeof value === "number" &&
        Number.isFinite(value)
      )
        include(value);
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

/** Whether a raw x is missing: null, undefined, a boolean or a blank string. */
const isMissingX = (raw: unknown) =>
  raw === null ||
  raw === undefined ||
  typeof raw === "boolean" ||
  (typeof raw === "string" && raw.trim() === "");

/**
 * The x of a row's value: a band's center, or the linear position. On a
 * linear scale a missing or non-finite x has none, `NaN`, which the marks
 * skip.
 */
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

/**
 * Lays out `input` for a chart `width` pixels wide, or for the first paint
 * when `width` is `null`.
 */
export const layout = (input: LayoutInput, width: number | null): Layout => {
  const margin: ChartMargin = {
    top: input.margin?.top ?? DEFAULT_MARGIN.top,
    right: input.margin?.right ?? DEFAULT_MARGIN.right,
    bottom: input.margin?.bottom ?? DEFAULT_MARGIN.bottom,
    left: input.margin?.left ?? DEFAULT_MARGIN.left,
  };
  const height = Math.max(0, finiteOr(input.height ?? DEFAULT_HEIGHT, 0));
  const plotHeight = Math.max(
    0,
    finiteOr(height - margin.top - margin.bottom, 0),
  );
  const plotWidth =
    width === null
      ? 1
      : Math.max(0, finiteOr(width - margin.left - margin.right, 0));
  const { data, xKey, series } = input;

  // Each stack's layers by name, bottom first, and each bar group's slots.
  const stacks = new Map<string, string[]>();
  const groups = new Map<string, string[]>();
  for (const mark of series) {
    const name = stackOf(mark);
    if (name !== undefined)
      stacks.set(name, [...(stacks.get(name) ?? []), mark.key]);
    if (mark._tag === "bar" && mark.group !== undefined && mark.group !== "") {
      const slots = groups.get(mark.group) ?? [];
      const slot = mark.stack ?? mark.key;
      if (!slots.includes(slot)) groups.set(mark.group, [...slots, slot]);
    }
  }

  const x = xScaleOf(input, plotWidth, width !== null);
  const yDomain = yDomainOf(input, stacks);
  const y = linearScale(
    yDomain.isNice ? nice(yDomain.domain) : yDomain.domain,
    [plotHeight, 0],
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
  const colors = seriesColors(series.map((mark) => mark.color));

  const pointsOf = (
    mark: Mark,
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

  return {
    width,
    height,
    margin,
    plotWidth,
    plotHeight,
    x,
    y,
    series: series.map((mark, index): SeriesLayout => {
      const color = colors[index] ?? "";
      if (mark._tag === "line") {
        const points = pointsOf(mark, (row) => xOf(row, xKey, x));
        return {
          _tag: "line",
          mark,
          points,
          color,
          path: linePath(points, mark.curve ?? "linear"),
        };
      }
      if (mark._tag === "area") {
        const points = pointsOf(mark, (row) => xOf(row, xKey, x));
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
      const points = pointsOf(mark, (row) => xOf(row, xKey, x));
      const radius = dotRadius(mark);
      return {
        _tag: "dot",
        mark,
        color,
        radius,
        points:
          mark.dodge === true && width !== null
            ? dodge(points, radius)
            : points,
      };
    }),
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
      series.points.map((point, index) => ({ index, series: s, x: point.x })),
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
