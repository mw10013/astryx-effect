import type { ChartProps } from "#astryx-effect/Chart.ts";
import type { ChartRow } from "#astryx-effect/chartLayout.ts";
import { area, bar, dot, line } from "#astryx-effect/chartMarks.ts";
import type { Case, Node } from "#parity/cases.ts";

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

/** Values on both sides of zero. */
const SWINGS: readonly ChartRow[] = MONTHS.map((row, i) => ({
  month: row.month ?? "",
  delta: [-6, 4, -9, 7, 2, -3][i] ?? 0,
}));

const AXES = [
  { position: "bottom" },
  { position: "left" },
] as const satisfies ChartProps["axes"];

export const cases: readonly Case[] = [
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
];
