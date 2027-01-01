import { Chart } from "astryx-effect/Chart.ts";
import {
  compactNumber,
  currency,
  monthYear,
  shortDate,
} from "astryx-effect/chartFormat.ts";
import { bar, line } from "astryx-effect/chartMarks.ts";
import { InternationalizationProvider } from "astryx-effect/InternationalizationProvider.ts";
import type * as Html from "effect/ui/html/Html";

const SALES = [
  { date: "2024-01-31", online: 41_200, stores: 28_900, target: 64_000 },
  { date: "2024-02-29", online: 38_600, stores: 31_400, target: 66_000 },
  { date: "2024-03-31", online: 52_300, stores: 27_800, target: 68_000 },
  { date: "2024-04-30", online: 47_900, stores: 33_100, target: 70_000 },
  { date: "2024-05-31", online: 61_800, stores: 35_600, target: 72_000 },
  { date: "2024-06-30", online: 58_400, stores: 39_200, target: 74_000 },
];

export const ChartLegendFormats = <M>(h: Html.H<M>) =>
  InternationalizationProvider(h, {
    locale: "en",
    calendar: "persian",
    view: (h) =>
      Chart(h, {
        props: {
          data: SALES,
          xKey: "date",
          series: [
            bar("online", { stack: "sales", formatValue: currency() }),
            bar("stores", { stack: "sales", formatValue: currency() }),
            line("target", { label: "Target", formatValue: compactNumber }),
          ],
          height: 260,
          grid: {},
          axes: [
            { position: "bottom", formatTick: monthYear },
            { position: "left", formatTick: currency() },
          ],
          formatXValue: shortDate,
          legend: { position: "top", alignment: "end" },
          title: "Sales by channel",
          subtitle: "Month-end totals against target, first half of 2024",
          tooltip: true,
        },
      }),
  });
