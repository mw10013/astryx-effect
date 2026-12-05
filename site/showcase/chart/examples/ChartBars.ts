import { Chart } from "astryx-effect/Chart.ts";
import { bar, line } from "astryx-effect/chartMarks.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

const QUARTERS = [
  { quarter: "Q1", hardware: 42, software: 31, services: 18, target: 70 },
  { quarter: "Q2", hardware: 38, software: 36, services: 22, target: 80 },
  { quarter: "Q3", hardware: 45, software: 40, services: 21, target: 90 },
  { quarter: "Q4", hardware: 51, software: 47, services: 26, target: 100 },
];

export const ChartBars = Html.component({
  name: "ChartBars",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    Chart(h, {
      props: {
        data: QUARTERS,
        xKey: "quarter",
        series: [
          bar("hardware", { stack: "sales", group: "q" }),
          bar("software", { stack: "sales", group: "q" }),
          bar("services", { group: "q" }),
          line("target", { dots: true }),
        ],
        height: 260,
        grid: {},
        axes: [{ position: "bottom" }, { position: "left" }],
        tooltip: true,
      },
    }),
});
