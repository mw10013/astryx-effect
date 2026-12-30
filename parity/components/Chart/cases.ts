import { dataVars } from "@astryxdesign/core/theme/dataTokens.stylex";

import type { ChartProps } from "#astryx-effect/Chart.ts";
import {
  compactNumber,
  currency,
  dateTimeFormat,
  fileSize,
  monthYear,
  numberFormat,
  percent,
  shortDate,
} from "#astryx-effect/chartFormat.ts";
import type { ChartRow } from "#astryx-effect/chartLayout.ts";
import {
  area,
  band,
  bar,
  candlestick,
  dot,
  dotGL,
  dotGLInteractive,
  errorBar,
  heatmapGL,
  line,
  referenceLine,
  streamGL,
  trendLine,
} from "#astryx-effect/chartMarks.ts";
import type { Case, Node } from "#parity/cases.ts";
import { WHOLE_PIXEL_POPUP } from "#parity/shared/cases.ts";

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly Chart: {
      readonly props: ChartProps;
      readonly children: readonly [];
    };
  }
}

const chart = (props: ChartProps): Node => ({
  component: "Chart",
  props,
  children: [],
});

const MONTHS: readonly ChartRow[] = [
  { month: "Jan", revenue: 12, cost: 5 },
  { month: "Feb", revenue: 19, cost: 9 },
  { month: "Mar", revenue: 7, cost: 14 },
  { month: "Apr", revenue: 23, cost: 6 },
  { month: "May", revenue: 15, cost: 11 },
  { month: "Jun", revenue: 30, cost: 8 },
];

/** Numeric x, so a linear scale with nice ticks. */
const WEEKS: readonly ChartRow[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(
  (week) => ({
    week,
    visits: Math.round(40 + 25 * Math.sin(week / 1.7) + week * 3),
    signups: Math.round(12 + 9 * Math.cos(week / 2.3)),
  }),
);

/** Thirty daily categories, more labels than a narrow axis fits. */
const DAYS: readonly ChartRow[] = Array.from({ length: 30 }, (_, i) => ({
  day: `Day ${String(i + 1)}`,
  value: 20 + ((i * 7) % 13),
}));

const rowsNamed = (
  names: readonly string[],
  count: number,
): readonly ChartRow[] =>
  Array.from({ length: count }, (_, i) => ({
    name: `${names[i % names.length] ?? ""}${i < names.length ? "" : ` ${String(i)}`}`,
    value: 20 + ((i * 7) % 13),
  }));

const REGIONS = [
  "North America",
  "Latin America",
  "Western Europe",
  "Middle East and Africa",
  "Asia Pacific",
  "Oceania",
];

/** Values on both sides of zero. */
const SWINGS: readonly ChartRow[] = MONTHS.map((row, i) => ({
  month: row.month ?? "",
  delta: [-6, 4, -9, 7, 2, -3][i] ?? 0,
}));

/** Money by month, with dates for x. */
const SALES: readonly ChartRow[] = [
  { date: "2024-01-15", revenue: 12_400, cost: 5100 },
  { date: "2024-02-15", revenue: 18_950, cost: 9800 },
  { date: "2024-03-15", revenue: 7300, cost: 14_200 },
  { date: "2024-04-15", revenue: 23_100, cost: 6050 },
  { date: "2024-05-15", revenue: null, cost: 11_700 },
  { date: "2024-06-15", revenue: 30_250, cost: 8400 },
];

const TRAFFIC: readonly ChartRow[] = [
  { hour: "2024-01-05T08:00:00Z", sent: 820, latency: 41.25, p95: 88.125 },
  { hour: "2024-01-05T09:00:00Z", sent: 48_500, latency: 38.5, p95: 79.5 },
  {
    hour: "2024-01-05T10:00:00Z",
    sent: 1_250_000,
    latency: 52.125,
    p95: 103.456,
  },
  { hour: "2024-01-05T11:00:00Z", sent: 3_400_000, latency: 64.8, p95: 131.2 },
  {
    hour: "2024-01-05T12:00:00Z",
    sent: 2_100_000,
    latency: 47.333,
    p95: 97.075,
  },
  { hour: "2024-01-05T13:00:00Z", sent: 960_000, latency: 39.9, p95: 84 },
];

const TIME_OF_DAY = dateTimeFormat({
  hour: "numeric",
  minute: "2-digit",
  timeZone: "UTC",
});

/** A ratio for x and large counts for y. */
const REACH: readonly ChartRow[] = [0.05, 0.2, 0.35, 0.5, 0.65, 0.8, 0.95].map(
  (share, i) => ({
    share,
    people:
      [1800, 42_000, 310_000, 1_250_000, 2_600_000, 7_400_000, 12_900_000][i] ??
      0,
  }),
);

const COLLECTIONS: readonly ChartRow[] = [
  {
    collection: "Linen",
    low: 18,
    average: 32,
    high: 55,
    lastLow: 15,
    last: 28,
    lastHigh: 41,
  },
  {
    collection: "Wool",
    low: 40,
    average: 61,
    high: 90,
    lastLow: 35,
    last: 52,
    lastHigh: 70,
  },
  {
    collection: "Silk",
    low: 75,
    average: 98,
    high: 140,
    lastLow: 60,
    last: 85,
    lastHigh: 120,
  },
  {
    collection: "Cotton",
    low: 12,
    average: 22,
    high: 30,
    lastLow: 10,
    last: 19,
    lastHigh: 33,
  },
];

const FORECAST: readonly ChartRow[] = WEEKS.map((row) => {
  const visits = Number(row.visits);
  const signups = Number(row.signups);
  return {
    ...row,
    visitsHigh: visits + 12,
    visitsLow: visits - 9,
    signupsHigh: signups + 6,
    signupsLow: signups - 4,
  };
});

const AXES = [
  { position: "bottom" },
  { position: "left" },
] as const satisfies ChartProps["axes"];

const QUOTES = [
  { day: "Mon", open: 23, high: 27, low: 22, close: 26, average: 24 },
  { day: "Tue", open: 26, high: 28, low: 21, close: 23, average: null },
  { day: "Wed", open: 23, high: 26, low: 22, close: 25, average: 25 },
  { day: "Thu", open: 25, high: 29, low: 24, close: 28, average: 26 },
];

export const cases: readonly Case[] = [
  {
    id: "chart-axis-titles",
    width: 600,
    node: chart({
      data: MONTHS,
      xKey: "month",
      series: [line("revenue")],
      axes: [{ position: "left" }, { position: "bottom" }],
      grid: {},
      bottomAxisTitle: "Reporting month",
      leftAxisTitle: "Revenue",
      height: 240,
    }),
  },
  {
    id: "chart-candlestick",
    width: 600,
    node: chart({
      data: QUOTES,
      xKey: "day",
      series: [
        candlestick({ open: "open", high: "high", low: "low", close: "close" }),
      ],
      axes: [{ position: "left" }, { position: "bottom" }],
      grid: {},
      yDomain: [20, 30],
      height: 240,
    }),
  },
  {
    id: "chart-trend-line",
    width: 600,
    node: chart({
      data: QUOTES,
      xKey: "day",
      series: [dot("close"), trendLine("average", { label: "Trend" })],
      axes: [{ position: "left" }, { position: "bottom" }],
      grid: {},
      yDomain: [20, 30],
      height: 240,
    }),
  },
  ...[600, 577].map((width) => ({
    id: `chart-line-${String(width)}`,
    width,
    node: chart({
      data: MONTHS,
      xKey: "month",
      series: [line("revenue"), line("cost")],
      grid: {},
      axes: AXES,
    }),
  })),
  ...[600, 577].map((width) => ({
    id: `chart-line-linear-dots-${String(width)}`,
    width,
    node: chart({
      data: WEEKS,
      xKey: "week",
      series: [line("visits", { dots: true }), line("signups", { dots: true })],
      grid: { vertical: true },
      axes: AXES,
    }),
  })),
  {
    id: "chart-line-curves",
    width: 600,
    node: chart({
      data: WEEKS,
      xKey: "week",
      series: [
        line("visits", { curve: "monotone" }),
        line("signups", { curve: "natural" }),
      ],
      axes: AXES,
    }),
  },
  {
    id: "chart-line-step",
    width: 377,
    node: chart({
      data: MONTHS,
      xKey: "month",
      series: [line("revenue", { curve: "step", strokeWidth: 3 })],
      height: 200,
      axes: AXES,
    }),
  },
  {
    id: "chart-line-color-gap",
    width: 600,
    node: chart({
      data: MONTHS.map((row) =>
        row.month === "Mar" ? { ...row, revenue: null } : row,
      ),
      xKey: "month",
      series: [
        line("cost"),
        line("revenue", {
          color: "var(--color-data-categorical-green)",
          dots: true,
        }),
      ],
      axes: AXES,
    }),
  },
  {
    id: "chart-axes-every-edge",
    width: 600,
    node: chart({
      data: WEEKS,
      xKey: "week",
      series: [line("visits")],
      margin: { top: 32, right: 48 },
      grid: { vertical: true, tickCount: 8 },
      axes: [
        { position: "top", showTicks: true, tickCount: 8 },
        { position: "right", showAxisLine: true },
        { position: "bottom", showTicks: true, tickCount: 8 },
        { position: "left", showTicks: true },
      ],
    }),
  },
  ...[600, 377].map((width) => ({
    id: `chart-axis-thinned-${String(width)}`,
    width,
    node: chart({
      data: DAYS,
      xKey: "day",
      series: [line("value")],
      axes: AXES,
    }),
  })),
  ...(
    [
      ["wrapped", 700, rowsNamed(REGIONS, 6), {}],
      ["shortened", 480, rowsNamed(REGIONS, 6), {}],
      ["one-line", 480, rowsNamed(REGIONS, 6), { maxLabelLines: 1 }],
      ["three-lines", 400, rowsNamed(REGIONS, 6), { maxLabelLines: 3 }],
      ["rotated", 600, rowsNamed(REGIONS, 16), {}],
      ["vertical", 420, rowsNamed(REGIONS, 20), {}],
      ["max-ticks-rotated", 600, rowsNamed(REGIONS, 40), { maxTicks: 14 }],
      ["japanese", 480, rowsNamed(["東京都の売上高", "大阪府の売上高"], 6), {}],
    ] as const
  ).flatMap(([form, width, data, options]) =>
    (["bottom", "top"] as const).map((position) => ({
      id: `chart-axis-${form}-${position}`,
      width,
      node: chart({
        data,
        xKey: "name",
        series: [bar("value")],
        grid: {},
        axes: [{ position, showTicks: true, ...options }, { position: "left" }],
      }),
    })),
  ),
  {
    id: "chart-axis-max-ticks-truncate",
    width: 600,
    node: chart({
      data: DAYS,
      xKey: "day",
      series: [line("value")],
      axes: [
        { position: "bottom", maxTicks: 4, truncate: 4 },
        { position: "left", tickCount: 3 },
      ],
    }),
  },
  {
    id: "chart-axis-zero",
    width: 600,
    node: chart({
      data: SWINGS,
      xKey: "month",
      series: [line("delta")],
      yBaseline: "zero",
      grid: {},
      axes: AXES,
    }),
  },
  {
    id: "chart-height-margin",
    width: 600,
    node: chart({
      data: MONTHS,
      xKey: "month",
      series: [line("revenue")],
      height: 180,
      margin: { top: 24, right: 32, bottom: 40, left: 56 },
      grid: {},
      axes: AXES,
    }),
  },
  {
    id: "chart-domains",
    width: 600,
    node: chart({
      data: WEEKS,
      xKey: "week",
      series: [line("visits", { dots: true })],
      xDomain: [0, 12],
      yDomain: [0, 120],
      grid: { vertical: true },
      axes: AXES,
    }),
  },
  ...(["auto", "data"] as const).map((yBaseline) => ({
    id: `chart-y-baseline-${yBaseline}`,
    width: 600,
    node: chart({
      data: WEEKS,
      xKey: "week",
      series: [line("visits")],
      yBaseline,
      grid: {},
      axes: AXES,
    }),
  })),
  ...[600, 577].map((width) => ({
    id: `chart-area-${String(width)}`,
    width,
    node: chart({
      data: MONTHS,
      xKey: "month",
      series: [area("revenue"), area("cost", { curve: "monotone" })],
      grid: {},
      axes: AXES,
    }),
  })),
  ...[600, 377].map((width) => ({
    id: `chart-area-stacked-gradient-${String(width)}`,
    width,
    node: chart({
      data: WEEKS,
      xKey: "week",
      series: [
        area("visits", { stack: "total", gradient: true }),
        area("signups", { stack: "total", gradient: true, opacity: 0.6 }),
      ],
      grid: { vertical: true },
      axes: AXES,
    }),
  })),
  {
    id: "chart-area-no-stroke-gap",
    width: 600,
    node: chart({
      data: MONTHS.map((row) =>
        row.month === "Apr" ? { ...row, revenue: null } : row,
      ),
      xKey: "month",
      series: [area("revenue", { stroke: false, curve: "natural" })],
      axes: AXES,
    }),
  },
  ...[600, 577].map((width) => ({
    id: `chart-bar-${String(width)}`,
    width,
    node: chart({
      data: MONTHS,
      xKey: "month",
      series: [bar("revenue")],
      grid: {},
      axes: AXES,
    }),
  })),
  ...[600, 377].map((width) => ({
    id: `chart-bar-grouped-${String(width)}`,
    width,
    node: chart({
      data: MONTHS,
      xKey: "month",
      series: [
        bar("revenue", { group: "money" }),
        bar("cost", { group: "money", radius: 0, opacity: 0.7 }),
      ],
      grid: {},
      axes: AXES,
    }),
  })),
  ...[600, 577].map((width) => ({
    id: `chart-bar-stacked-${String(width)}`,
    width,
    node: chart({
      data: MONTHS,
      xKey: "month",
      series: [
        bar("cost", { stack: "total" }),
        bar("revenue", { stack: "total", radius: 8 }),
      ],
      axes: AXES,
    }),
  })),
  {
    id: "chart-bar-stacked-grouped",
    width: 600,
    node: chart({
      data: MONTHS.map((row, i) => ({ ...row, target: 10 + i * 3 })),
      xKey: "month",
      series: [
        bar("cost", { stack: "spend", group: "g" }),
        bar("revenue", { stack: "spend", group: "g" }),
        bar("target", { group: "g" }),
      ],
      axes: AXES,
    }),
  },
  {
    id: "chart-bar-negative",
    width: 600,
    node: chart({
      data: SWINGS,
      xKey: "month",
      series: [bar("delta", { color: "var(--color-data-categorical-red)" })],
      grid: {},
      axes: AXES,
    }),
  },
  {
    id: "chart-bar-negative-stacked",
    width: 600,
    node: chart({
      data: SWINGS.map((row, i) => ({
        ...row,
        more: [3, -2, 4, -5, 1, 2][i] ?? 0,
      })),
      xKey: "month",
      series: [bar("delta", { stack: "net" }), bar("more", { stack: "net" })],
      axes: AXES,
    }),
  },
  {
    id: "chart-bar-line",
    width: 600,
    node: chart({
      data: MONTHS,
      xKey: "month",
      series: [bar("revenue", { opacity: 0.5 }), line("cost", { dots: true })],
      grid: {},
      axes: AXES,
    }),
  },
  ...[600, 577].map((width) => ({
    id: `chart-dot-${String(width)}`,
    width,
    node: chart({
      data: WEEKS,
      xKey: "week",
      series: [dot("visits"), dot("signups", { radius: 6, opacity: 0.5 })],
      grid: { vertical: true },
      axes: AXES,
    }),
  })),
  {
    id: "chart-dot-dodge",
    width: 600,
    node: chart({
      data: [
        { team: "Red", score: 4 },
        { team: "Red", score: 6 },
        { team: "Red", score: 5 },
        { team: "Blue", score: 7 },
        { team: "Blue", score: 7 },
        { team: "Green", score: 3 },
      ],
      xKey: "team",
      series: [dot("score", { dodge: true })],
      axes: AXES,
    }),
  },
  {
    id: "chart-tooltip-selected-line",
    width: 600,
    node: chart({
      data: MONTHS,
      xKey: "month",
      series: [bar("revenue"), line("cost")],
      axes: AXES,
      tooltip: { series: [line("cost")] },
    }),
    state: { pointer: { x: 190, y: 150 }, opensPopover: true },
    expectedDiff: WHOLE_PIXEL_POPUP,
  },
  ...[600, 577].map((width) => ({
    id: `chart-tooltip-line-${String(width)}`,
    width,
    node: chart({
      data: MONTHS,
      xKey: "month",
      series: [line("revenue"), line("cost", { label: "Cost" })],
      grid: {},
      axes: AXES,
      tooltip: true,
    }),
    state: { pointer: { x: 190, y: 150 }, opensPopover: true },
    expectedDiff: WHOLE_PIXEL_POPUP,
  })),
  {
    id: "chart-tooltip-bars-grouped",
    width: 600,
    node: chart({
      data: MONTHS,
      xKey: "month",
      series: [
        bar("revenue", { group: "money" }),
        bar("cost", { group: "money" }),
      ],
      axes: AXES,
      tooltip: true,
    }),
    state: { pointer: { x: 290, y: 200 }, opensPopover: true },
    expectedDiff: WHOLE_PIXEL_POPUP,
  },
  {
    id: "chart-tooltip-area-linear",
    width: 600,
    node: chart({
      data: WEEKS,
      xKey: "week",
      series: [
        area("visits", { stack: "total" }),
        area("signups", { stack: "total" }),
      ],
      axes: AXES,
      tooltip: true,
    }),
    state: { pointer: { x: 160, y: 120 }, opensPopover: true },
    expectedDiff: WHOLE_PIXEL_POPUP,
  },
  {
    id: "chart-tooltip-single-gap",
    width: 600,
    node: chart({
      data: MONTHS.map((row) =>
        row.month === "Feb" ? { ...row, revenue: null } : row,
      ),
      xKey: "month",
      series: [line("revenue", { dots: true })],
      axes: AXES,
      tooltip: true,
    }),
    state: { pointer: { x: 190, y: 150 }, opensPopover: true },
    expectedDiff: WHOLE_PIXEL_POPUP,
  },
  {
    id: "chart-tooltip-dots-options",
    width: 600,
    node: chart({
      data: WEEKS,
      xKey: "week",
      series: [dot("visits"), line("signups")],
      axes: AXES,
      tooltip: { hoverIndicator: false, placement: "left" },
    }),
    state: { pointer: { x: 420, y: 150 }, opensPopover: true },
    expectedDiff: WHOLE_PIXEL_POPUP,
  },
  {
    id: "chart-tooltip-top-no-dots",
    width: 600,
    node: chart({
      data: MONTHS,
      xKey: "month",
      series: [line("revenue"), line("cost")],
      margin: { top: 120 },
      height: 360,
      axes: AXES,
      tooltip: { placement: "top", showHoverDots: false },
    }),
    state: { pointer: { x: 300, y: 250 }, opensPopover: true },
    expectedDiff: WHOLE_PIXEL_POPUP,
  },
  {
    id: "chart-tooltip-flip",
    width: 1240,
    node: chart({
      data: WEEKS,
      xKey: "week",
      series: [line("visits"), line("signups")],
      margin: { right: 8 },
      axes: AXES,
      tooltip: true,
    }),
    state: { pointer: { x: 1230, y: 150 }, opensPopover: true },
  },
  {
    id: "chart-tooltip-point",
    width: 600,
    node: chart({
      data: MONTHS,
      xKey: "month",
      series: [dot("revenue")],
      axes: AXES,
      tooltip: true,
    }),
    state: { pointer: { x: 274, y: 244 }, opensPopover: true },
    expectedDiff: WHOLE_PIXEL_POPUP,
  },
  {
    id: "chart-tooltip-point-multi",
    width: 600,
    node: chart({
      data: MONTHS,
      xKey: "month",
      series: [dot("revenue"), dot("cost", { label: "Cost" })],
      axes: AXES,
      tooltip: true,
    }),
    state: { pointer: { x: 188, y: 212 }, opensPopover: true },
    expectedDiff: WHOLE_PIXEL_POPUP,
  },
  {
    id: "chart-tooltip-point-top",
    width: 600,
    node: chart({
      data: MONTHS,
      xKey: "month",
      series: [dot("revenue")],
      margin: { top: 120 },
      height: 360,
      axes: AXES,
      tooltip: { placement: "top" },
    }),
    state: { pointer: { x: 358, y: 189 }, opensPopover: true },
    expectedDiff: WHOLE_PIXEL_POPUP,
  },
  ...[600, 577].map((width) => ({
    id: `chart-legend-bottom-${String(width)}`,
    width,
    node: chart({
      data: MONTHS,
      xKey: "month",
      series: [bar("revenue"), line("cost", { label: "Cost" })],
      grid: {},
      axes: AXES,
      legend: true,
    }),
  })),
  {
    id: "chart-legend-top-center",
    width: 600,
    node: chart({
      data: MONTHS,
      xKey: "month",
      series: [
        line("revenue"),
        line("cost"),
        dot("revenue", { label: "Dots" }),
      ],
      axes: AXES,
      legend: { position: "top", alignment: "center" },
    }),
  },
  ...[600, 577].map((width) => ({
    id: `chart-legend-start-${String(width)}`,
    width,
    node: chart({
      data: MONTHS,
      xKey: "month",
      series: [line("revenue"), area("cost")],
      grid: {},
      axes: AXES,
      legend: { position: "start" },
    }),
  })),
  {
    id: "chart-legend-end-items",
    width: 600,
    node: chart({
      data: MONTHS,
      xKey: "month",
      series: [bar("revenue"), line("cost")],
      axes: AXES,
      legend: {
        position: "end",
        alignment: "end",
        items: [
          {
            label: "Actual revenue",
            color: dataVars["--color-data-categorical-blue"],
            type: "bar",
          },
          { label: "Plan", color: dataVars["--color-data-categorical-green"] },
        ],
      },
    }),
  },
  {
    id: "chart-title-subtitle",
    width: 600,
    node: chart({
      data: MONTHS,
      xKey: "month",
      series: [line("revenue"), line("cost")],
      axes: AXES,
      legend: true,
      title: "Monthly revenue",
      subtitle: "Revenue and cost, first half of the year",
    }),
  },
  ...[600, 320].map((width) => ({
    id: `chart-title-wide-labels-${String(width)}`,
    width,
    node: chart({
      data: SALES,
      xKey: "date",
      series: [bar("revenue")],
      axes: [
        { position: "bottom", formatTick: monthYear },
        {
          position: "left",
          formatTick: currency("$", { compact: false }),
          showTicks: true,
        },
      ],
      title: "Revenue",
    }),
  })),
  {
    id: "chart-title-legend-start",
    width: 577,
    node: chart({
      data: MONTHS,
      xKey: "month",
      series: [bar("revenue")],
      axes: AXES,
      legend: { position: "start", alignment: "center" },
      title: "Revenue",
    }),
  },
  ...[600, 577].map((width) => ({
    id: `chart-format-axes-${String(width)}`,
    width,
    node: chart({
      data: SALES,
      xKey: "date",
      series: [bar("revenue"), bar("cost", { stack: "money" })],
      grid: {},
      axes: [
        { position: "bottom", formatTick: monthYear },
        { position: "left", formatTick: currency() },
      ],
    }),
  })),
  {
    id: "chart-format-linear",
    width: 600,
    node: chart({
      data: REACH,
      xKey: "share",
      series: [line("people", { dots: true })],
      grid: { vertical: true },
      axes: [
        { position: "bottom", formatTick: percent },
        { position: "left", formatTick: compactNumber },
      ],
    }),
  },
  {
    id: "chart-format-negative",
    width: 600,
    node: chart({
      data: SWINGS.map((row) => ({
        ...row,
        delta: Number(row.delta) * 1250,
      })),
      xKey: "month",
      series: [bar("delta")],
      axes: [
        { position: "bottom" },
        { position: "left", formatTick: currency("€"), truncate: 4 },
      ],
    }),
  },
  {
    id: "chart-format-tooltip",
    width: 600,
    node: chart({
      data: SALES,
      xKey: "date",
      series: [
        line("revenue", { formatValue: currency() }),
        line("cost", { formatValue: compactNumber }),
      ],
      axes: [
        { position: "bottom", formatTick: shortDate },
        { position: "left", formatTick: compactNumber },
      ],
      formatXValue: shortDate,
      tooltip: true,
      title: "Sales",
    }),
    state: { pointer: { x: 400, y: 200 }, opensPopover: true },
    expectedDiff: WHOLE_PIXEL_POPUP,
  },
  {
    id: "chart-format-time-size",
    width: 600,
    node: chart({
      data: TRAFFIC,
      xKey: "hour",
      series: [bar("sent")],
      grid: {},
      axes: [
        { position: "bottom", formatTick: TIME_OF_DAY },
        { position: "left", formatTick: fileSize },
      ],
    }),
  },
  {
    id: "chart-format-size-tooltip",
    width: 600,
    node: chart({
      data: TRAFFIC,
      xKey: "hour",
      series: [line("sent", { formatValue: fileSize })],
      axes: [
        { position: "bottom", formatTick: TIME_OF_DAY },
        { position: "left", formatTick: fileSize },
      ],
      formatXValue: TIME_OF_DAY,
      tooltip: true,
    }),
    state: { pointer: { x: 400, y: 200 }, opensPopover: true },
    expectedDiff: WHOLE_PIXEL_POPUP,
  },
  {
    id: "chart-format-number-tooltip",
    width: 600,
    node: chart({
      data: TRAFFIC,
      xKey: "hour",
      series: [
        line("latency", {
          formatValue: numberFormat({
            style: "unit",
            unit: "millisecond",
            maximumFractionDigits: 1,
          }),
        }),
        line("p95", {
          formatValue: numberFormat({ maximumFractionDigits: 2 }),
        }),
      ],
      axes: [
        { position: "bottom", formatTick: TIME_OF_DAY },
        {
          position: "left",
          formatTick: numberFormat({ minimumFractionDigits: 1 }),
        },
      ],
      formatXValue: TIME_OF_DAY,
      tooltip: true,
    }),
    state: { pointer: { x: 400, y: 200 }, opensPopover: true },
    expectedDiff: WHOLE_PIXEL_POPUP,
  },
  {
    id: "chart-tooltip-legend-start",
    width: 600,
    node: chart({
      data: MONTHS,
      xKey: "month",
      series: [line("revenue"), line("cost")],
      axes: AXES,
      legend: { position: "start" },
      tooltip: true,
    }),
    state: { pointer: { x: 330, y: 150 }, opensPopover: true },
    expectedDiff: WHOLE_PIXEL_POPUP,
  },
  {
    id: "chart-reference-line-y-labels",
    width: 600,
    node: chart({
      data: MONTHS,
      xKey: "month",
      series: [
        line("revenue"),
        referenceLine({ y: 17.7, label: "Average" }),
        referenceLine({
          y: 25,
          label: "Target",
          labelPosition: "start",
          color: dataVars["--color-data-categorical-red"],
          strokeWidth: 2,
          strokeDasharray: "2 2",
        }),
      ],
      grid: {},
      axes: AXES,
    }),
  },
  {
    id: "chart-reference-line-y-band",
    width: 600,
    node: chart({
      data: MONTHS,
      xKey: "month",
      series: [
        referenceLine({ y: 10, y2: 20, label: "Normal", bandOpacity: 0.2 }),
        line("revenue"),
      ],
      grid: {},
      axes: AXES,
    }),
  },
  {
    id: "chart-reference-line-x-band",
    width: 600,
    node: chart({
      data: MONTHS,
      xKey: "month",
      series: [
        bar("revenue"),
        referenceLine({ x: "Mar", label: "Launch" }),
        referenceLine({
          x: "Apr",
          x2: "May",
          label: "Sale",
          labelPosition: "start",
        }),
      ],
      axes: AXES,
    }),
  },
  {
    id: "chart-reference-line-x-numeric",
    width: 600,
    node: chart({
      data: WEEKS,
      xKey: "week",
      series: [
        line("visits"),
        referenceLine({ x: 4.5, label: "Release" }),
        referenceLine({ x: 9, x2: 13, label: "Forecast" }),
      ],
      grid: { vertical: true },
      axes: AXES,
    }),
  },
  {
    id: "chart-reference-line-widens-y",
    width: 600,
    node: chart({
      data: MONTHS,
      xKey: "month",
      series: [
        line("revenue"),
        referenceLine({ y: 100, label: "Coverage 100%" }),
      ],
      grid: {},
      axes: AXES,
    }),
  },
  {
    id: "chart-reference-line-fixed-domain",
    width: 600,
    node: chart({
      data: MONTHS,
      xKey: "month",
      series: [
        line("revenue"),
        referenceLine({ y: 40, label: "Hidden" }),
        referenceLine({ y: 25, y2: 45, label: "Cut" }),
      ],
      yDomain: [0, 30],
      grid: {},
      axes: AXES,
    }),
  },
  {
    id: "chart-error-bar",
    width: 600,
    node: chart({
      data: COLLECTIONS,
      xKey: "collection",
      series: [dot("average"), errorBar({ high: "high", low: "low" })],
      grid: {},
      axes: AXES,
    }),
  },
  {
    id: "chart-error-bar-grouped",
    width: 600,
    node: chart({
      data: COLLECTIONS,
      xKey: "collection",
      series: [
        bar("last", { group: "season", opacity: 0.6 }),
        bar("average", { group: "season" }),
        errorBar({ high: "lastHigh", low: "lastLow", series: "last" }),
        errorBar({
          high: "high",
          low: "low",
          series: "average",
          capWidth: 12,
          strokeWidth: 2,
          color: dataVars["--color-data-categorical-red"],
        }),
      ],
      grid: {},
      axes: AXES,
    }),
  },
  {
    id: "chart-band",
    width: 600,
    node: chart({
      data: FORECAST,
      xKey: "week",
      series: [
        line("visits"),
        band({
          upper: "visitsHigh",
          lower: "visitsLow",
          color: dataVars["--color-data-categorical-green"],
          opacity: 0.3,
        }),
      ],
      grid: { vertical: true },
      axes: AXES,
    }),
  },
  {
    id: "chart-band-follows-line",
    width: 600,
    node: chart({
      data: FORECAST,
      xKey: "week",
      series: [
        band({ upper: "visitsHigh", lower: "visitsLow", series: "visits" }),
        band({ upper: "signupsHigh", lower: "signupsLow", series: "signups" }),
        line("visits"),
        line("signups"),
      ],
      grid: { vertical: true },
      axes: AXES,
      legend: true,
    }),
  },
  {
    id: "chart-tooltip-utility-marks",
    width: 600,
    node: chart({
      data: FORECAST,
      xKey: "week",
      series: [
        band({ upper: "visitsHigh", lower: "visitsLow", series: "visits" }),
        line("visits"),
        line("signups"),
        errorBar({ high: "signupsHigh", low: "signupsLow" }),
        referenceLine({ y: 50, label: "Average" }),
      ],
      axes: AXES,
      tooltip: true,
    }),
    state: { pointer: { x: 250, y: 150 }, opensPopover: true },
  },
  {
    id: "chart-gl-dots",
    width: 480,
    node: chart({
      xKey: "week",
      data: WEEKS,
      xDomain: [0, 11],
      yDomain: [0, 90],
      height: 200,
      series: [dotGL("visits", { color: "#137b78", size: 12, opacity: 0.6 })],
    }),
  },
  {
    id: "chart-gl-interactive-dots",
    width: 480,
    node: chart({
      xKey: "week",
      data: WEEKS,
      xDomain: [0, 11],
      yDomain: [0, 90],
      height: 200,
      series: [dotGLInteractive("signups", { color: "#6946ae", size: 8 })],
    }),
    expectedDiff: {
      reason:
        "Interactive dots use the requested opacity with premultiplied alpha. Astryx's blend applies the alpha again and darkens the points.",
    },
  },
  {
    id: "chart-gl-heatmap",
    width: 480,
    node: chart({
      xKey: "hour",
      data: [
        { hour: "AM", team: "API", count: 1 },
        { hour: "PM", team: "API", count: 8 },
        { hour: "AM", team: "Web", count: 4 },
        { hour: "PM", team: "Web", count: 12 },
      ],
      height: 200,
      series: [
        heatmapGL({
          yKey: "team",
          valueKey: "count",
          colorRange: ["#e3eaff", "#233e95"],
          domain: [0, 12],
          cellGap: 3,
        }),
      ],
    }),
  },
  {
    id: "chart-gl-stream",
    width: 480,
    expectedDiff: {
      reason:
        "Stream stroke width is in CSS pixels. Astryx draws a native GL line in supersampled buffer pixels.",
    },
    node: chart({
      xKey: "second",
      data: [
        { second: 0, load: 20 },
        { second: 1, load: 30 },
        { second: 2, load: 30 },
        { second: 3, load: 30 },
      ],
      height: 200,
      xDomain: [0, 4],
      yDomain: [0, 90],
      series: [
        streamGL({
          key: "load",
          color: "#198754",
          lineWidth: 1,
          opacity: 0.7,
          bufferSize: 3,
        }),
      ],
    }),
  },
];
