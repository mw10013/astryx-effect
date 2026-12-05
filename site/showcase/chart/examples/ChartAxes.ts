import { Chart } from "astryx-effect/Chart.ts";
import { line } from "astryx-effect/chartMarks.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

const DAYS = Array.from({ length: 30 }, (_, i) => ({
  day: `Nov ${String(i + 1)}`,
  balance: Math.round(18 * Math.sin(i / 3) + i - 12),
}));

export const ChartAxes = Html.component({
  name: "ChartAxes",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    Chart(h, {
      props: {
        data: DAYS,
        xKey: "day",
        series: [line("balance", { curve: "monotone" })],
        height: 260,
        yBaseline: "zero",
        margin: { right: 48 },
        grid: {},
        axes: [
          { position: "bottom", showTicks: true },
          { position: "left" },
          { position: "right", showAxisLine: true, tickCount: 3 },
        ],
      },
    }),
});
