import { Chart } from "astryx-effect/Chart.ts";
import { area } from "astryx-effect/chartMarks.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

const TRAFFIC = [
  { day: 1, organic: 320, paid: 140, referral: 60 },
  { day: 2, organic: 360, paid: 150, referral: 72 },
  { day: 3, organic: 340, paid: 190, referral: 64 },
  { day: 4, organic: 410, paid: 210, referral: 90 },
  { day: 5, organic: 470, paid: 180, referral: 102 },
  { day: 6, organic: 390, paid: 120, referral: 84 },
  { day: 7, organic: 350, paid: 110, referral: 70 },
];

export const ChartAreas = Html.component({
  name: "ChartAreas",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    Chart(h, {
      props: {
        data: TRAFFIC,
        xKey: "day",
        series: [
          area("organic", { stack: "visits", gradient: true }),
          area("paid", { stack: "visits", gradient: true }),
          area("referral", { stack: "visits", gradient: true }),
        ],
        height: 260,
        grid: {},
        axes: [{ position: "bottom" }, { position: "left" }],
        tooltip: true,
      },
    }),
});
