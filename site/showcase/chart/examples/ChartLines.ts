import { Chart } from "astryx-effect/Chart.ts";
import { line } from "astryx-effect/chartMarks.ts";
import type * as Html from "effect/ui/html/Html";

const REVENUE = [
  { month: "Jan", revenue: 42, cost: 28 },
  { month: "Feb", revenue: 48, cost: 30 },
  { month: "Mar", revenue: 45, cost: 34 },
  { month: "Apr", revenue: 57, cost: 33 },
  { month: "May", revenue: 61, cost: 37 },
  { month: "Jun", revenue: 74, cost: 41 },
];

const revenue = line("revenue", { label: "Revenue" });
const cost = line("cost", { label: "Cost" });

export const ChartLines = <M>(h: Html.H<M>) =>
  Chart(h, {
    props: {
      data: REVENUE,
      xKey: "month",
      series: [revenue, cost],
      height: 260,
      grid: {},
      axes: [{ position: "bottom" }, { position: "left" }],
      tooltip: { series: [cost, revenue] },
    },
  });
