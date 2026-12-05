import { Chart } from "astryx-effect/Chart.ts";
import { line } from "astryx-effect/chartMarks.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

const REVENUE = [
  { month: "Jan", revenue: 42, cost: 28 },
  { month: "Feb", revenue: 48, cost: 30 },
  { month: "Mar", revenue: 45, cost: 34 },
  { month: "Apr", revenue: 57, cost: 33 },
  { month: "May", revenue: 61, cost: 37 },
  { month: "Jun", revenue: 74, cost: 41 },
];

export const ChartLines = Html.component({
  name: "ChartLines",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    Chart(h, {
      props: {
        data: REVENUE,
        xKey: "month",
        series: [line("revenue"), line("cost")],
        height: 260,
        grid: {},
        axes: [{ position: "bottom" }, { position: "left" }],
        tooltip: true,
      },
    }),
});
