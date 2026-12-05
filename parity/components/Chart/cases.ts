import type { ChartProps } from "#astryx-effect/Chart.ts";
import type { ChartRow } from "#astryx-effect/chartLayout.ts";
import { line } from "#astryx-effect/chartMarks.ts";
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
];
