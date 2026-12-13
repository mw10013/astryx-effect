import { Chart } from "astryx-effect/Chart.ts";
import { currency } from "astryx-effect/chartFormat.ts";
import {
  band,
  dot,
  errorBar,
  line,
  referenceLine,
} from "astryx-effect/chartMarks.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

const COLLECTIONS = [
  { collection: "Linen", low: 18, average: 32, high: 55 },
  { collection: "Wool", low: 40, average: 61, high: 90 },
  { collection: "Silk", low: 75, average: 98, high: 140 },
  { collection: "Cotton", low: 12, average: 22, high: 30 },
];

const WEEKS = [62, 70, 81, 77, 88, 94, 90, 101].map((coverage, i) => ({
  week: i + 1,
  coverage,
  high: coverage + 6 + i,
  low: coverage - 6 - i,
}));

export const ChartUtilityMarks = Html.component({
  name: "ChartUtilityMarks",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    h.div.children(
      Chart(h, {
        key: "prices",
        props: {
          data: COLLECTIONS,
          xKey: "collection",
          series: [
            errorBar({ high: "high", low: "low" }),
            dot("average", { label: "Average price", formatValue: currency() }),
            referenceLine({ y: 53, label: "Average" }),
          ],
          height: 240,
          grid: {},
          axes: [{ position: "bottom" }, { position: "left" }],
          tooltip: true,
        },
      }),
      Chart(h, {
        key: "coverage",
        props: {
          data: WEEKS,
          xKey: "week",
          series: [
            band({ upper: "high", lower: "low", series: "coverage" }),
            line("coverage", { label: "Coverage" }),
            referenceLine({ y: 100, label: "Target", labelPosition: "start" }),
            referenceLine({ x: 6, x2: 8, label: "Forecast" }),
          ],
          height: 240,
          grid: { vertical: true },
          axes: [{ position: "bottom" }, { position: "left" }],
          tooltip: true,
        },
      }),
    ),
});
