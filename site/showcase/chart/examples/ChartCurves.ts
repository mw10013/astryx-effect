import { Chart } from "astryx-effect/Chart.ts";
import { line } from "astryx-effect/chartMarks.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

const LATENCY = [
  { hour: 0, p50: 120, p95: 310 },
  { hour: 3, p50: 110, p95: 280 },
  { hour: 6, p50: 135, p95: 360 },
  { hour: 9, p50: 180, p95: 520 },
  { hour: 12, p50: 210, p95: 610 },
  { hour: 15, p50: 190, p95: null },
  { hour: 18, p50: 170, p95: 470 },
  { hour: 21, p50: 140, p95: 390 },
];

export const ChartCurves = Html.component({
  name: "ChartCurves",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    Chart(h, {
      props: {
        data: LATENCY,
        xKey: "hour",
        series: [
          line("p50", { curve: "monotone", dots: true, label: "Median" }),
          line("p95", {
            curve: "step",
            color: "var(--color-data-categorical-purple)",
            label: "95th percentile",
          }),
        ],
        height: 260,
        grid: { vertical: true },
        axes: [{ position: "bottom" }, { position: "left" }],
      },
    }),
});
