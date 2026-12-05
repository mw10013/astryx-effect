import type { ChartRow } from "#astryx-effect/chartLayout.ts";
import { line, type Mark } from "#astryx-effect/chartMarks.ts";
import type { Case, Node } from "#parity/cases.ts";

interface ChartCaseProps {
  readonly data: readonly ChartRow[];
  readonly xKey: string;
  readonly series: readonly Mark[];
}

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly Chart: {
      readonly props: ChartCaseProps;
      readonly children: readonly [];
    };
  }
}

const chart = (props: ChartCaseProps): Node => ({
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

export const cases: readonly Case[] = [
  {
    id: "chart-line",
    width: 600,
    node: chart({
      data: MONTHS,
      xKey: "month",
      series: [line("revenue"), line("cost")],
    }),
    expectedDiff: {
      reason: "The port's Chart lands in the PR stacked on this one.",
      isBug: true,
      maxPixels: 3513,
    },
  },
];
