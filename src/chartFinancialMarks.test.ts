import { assert, it } from "@effect/vitest";

import { isPrimarySeries, layout } from "./chartLayout.ts";
import { bar, candlestick, line, trendLine } from "./chartMarks.ts";
import { tooltipRows } from "./ChartTooltip.ts";

const data = [
  { hour: 1, open: 20, high: 28, low: 18, close: 26, average: 21 },
  { hour: 2, open: 26, high: 30, low: null, close: 24, average: null },
  { hour: 6, open: 24, high: 25, low: 20, close: 21, average: 33 },
];

const candle = candlestick({
  open: "open",
  high: "high",
  low: "low",
  close: "close",
  upColor: "green",
  downColor: "red",
});

it("draws complete candles using the closest numeric x spacing and exposes the four fields", () => {
  const plot = layout(
    { data, xKey: "hour", series: [candle], xDomain: [1, 6] },
    600,
  );
  const series = plot.series[0];
  assert(series?._tag === "candlestick");
  assert.equal(series.candles.length, 2);
  assert.closeTo(series.bodyWidth, plot.plotWidth * 0.12, 0.0001);
  assert.deepEqual(
    series.candles.map(({ color }) => color),
    ["green", "red"],
  );
  assert.isAtMost(plot.y.domain[0], 18);
  assert.isAtLeast(plot.y.domain[1], 30);
  const row = data[0];
  assert(row !== undefined);
  const tooltip = tooltipRows(plot, row, { mode: "row", index: 0, series: 0 });
  assert.deepEqual(
    tooltip.map(({ key, text }) => [key, text]),
    [
      ["open", "20"],
      ["high", "28"],
      ["low", "18"],
      ["close", "26"],
    ],
  );
});

it("joins a trend across a missing value and includes it in the domain without a primary series", () => {
  const plot = layout(
    {
      data,
      xKey: "hour",
      series: [line("close"), trendLine("average", { label: "Average" })],
    },
    600,
  );
  const trend = plot.series[1];
  assert(trend?._tag === "trendLine");
  assert.isFalse(isPrimarySeries(trend));
  assert.equal(trend.points.length, 0);
  assert.match(trend.path, /^M[^M]+L[^M]+$/u);
  assert.equal(trend.badge?.text, "Average");
  assert.isAtLeast(plot.y.domain[1], 33);
});

it("includes unstacked mark values even when the same fields are also stacked", () => {
  const data = [
    { day: "Mon", offset: -100, close: 30 },
    { day: "Tue", offset: -100, close: 40 },
  ];
  const stacked = [
    bar("offset", { stack: "total" }),
    bar("close", { stack: "total" }),
  ];
  const plot = layout(
    { data, xKey: "day", series: [...stacked, trendLine("close")] },
    600,
  );
  assert.isAtMost(plot.y.domain[0], -100);
  assert.isAtLeast(plot.y.domain[1], 40);
});
