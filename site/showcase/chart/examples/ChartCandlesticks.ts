import { Chart } from "astryx-effect/Chart.ts";
import { currency } from "astryx-effect/chartFormat.ts";
import { candlestick, trendLine } from "astryx-effect/chartMarks.ts";
import type * as Html from "effect/ui/html/Html";

const quotes = [
  { date: "Apr 7", open: 31, high: 34, low: 30, close: 33, average: null },
  { date: "Apr 8", open: 33, high: 35, low: 29, close: 30, average: null },
  { date: "Apr 9", open: 30, high: 34, low: 29, close: 32, average: 31.67 },
  { date: "Apr 10", open: 32, high: 37, low: 31, close: 36, average: 32.67 },
  { date: "Apr 11", open: 36, high: 38, low: 33, close: 34, average: 34 },
];

export const ChartCandlesticks = <M>(h: Html.H<M>) =>
  Chart(h, {
    props: {
      data: quotes,
      title: "Northwind sample prices",
      subtitle: "Session prices in dollars with a three-session average close.",
      xKey: "date",
      series: [
        candlestick({
          open: "open",
          high: "high",
          low: "low",
          close: "close",
          formatValue: currency(),
        }),
        trendLine("average", { label: "Average close" }),
      ],
      height: 250,
      grid: {},
      axes: [{ position: "left" }, { position: "bottom" }],
      tooltip: true,
    },
  });
