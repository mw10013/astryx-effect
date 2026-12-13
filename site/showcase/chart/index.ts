import type { Showcase } from "#site/showcase.ts";

import { ChartAreas } from "./examples/ChartAreas.ts";
import chartAreasCode from "./examples/ChartAreas.ts?raw";
import { ChartAxes } from "./examples/ChartAxes.ts";
import chartAxesCode from "./examples/ChartAxes.ts?raw";
import { ChartBars } from "./examples/ChartBars.ts";
import chartBarsCode from "./examples/ChartBars.ts?raw";
import { ChartCurves } from "./examples/ChartCurves.ts";
import chartCurvesCode from "./examples/ChartCurves.ts?raw";
import { ChartDots } from "./examples/ChartDots.ts";
import chartDotsCode from "./examples/ChartDots.ts?raw";
import { ChartIntlFormats } from "./examples/ChartIntlFormats.ts";
import chartIntlFormatsCode from "./examples/ChartIntlFormats.ts?raw";
import { ChartLegendFormats } from "./examples/ChartLegendFormats.ts";
import chartLegendFormatsCode from "./examples/ChartLegendFormats.ts?raw";
import { ChartLines } from "./examples/ChartLines.ts";
import chartLinesCode from "./examples/ChartLines.ts?raw";
import { ChartPressPoint } from "./examples/ChartPressPoint.ts";
import chartPressPointCode from "./examples/ChartPressPoint.ts?raw";
import { ChartUtilityMarks } from "./examples/ChartUtilityMarks.ts";
import chartUtilityMarksCode from "./examples/ChartUtilityMarks.ts?raw";

export const showcase: Showcase = {
  slug: "chart",
  name: "Chart",
  description:
    "Marks drawn against one x and one y scale, with a grid behind them and axes on any edge. The server's HTML is already the chart: x is laid out in fractions of the plot until the chart measures its width, then in Astryx's pixels.",
  examples: [
    {
      id: "lines",
      title: "Lines over categories",
      description:
        "Each `line()` takes the next color of the categorical palette. Categories put x on a band scale, each value at its band's center; `grid` and `axes` take `ChartGrid`'s and `ChartAxis`'s props. With `tooltip`, hovering shows the nearest row's values, and once the chart has focus the arrow keys, Home and End step through the rows; the chart holds the active row itself.",
      code: chartLinesCode,
      render: (h) => ChartLines(h, {}),
    },
    {
      id: "curves",
      title: "Curves, dots and gaps",
      description:
        "Numbers put x on a linear scale with round ticks. `curve` joins the points, `dots` marks them, and a `null` value leaves a gap. `color` takes any CSS color, such as a data token.",
      code: chartCurvesCode,
      render: (h) => ChartCurves(h, {}),
    },
    {
      id: "areas",
      title: "Stacked areas",
      description:
        "Areas that share a `stack` name pile up from zero, each on the one below. `gradient` fades the fill to transparent at the bottom; `stroke: false` drops the top edge.",
      code: chartAreasCode,
      render: (h) => ChartAreas(h, {}),
    },
    {
      id: "bars",
      title: "Stacked and grouped bars",
      description:
        "Bars need categories on x. Bars that share a `group` sit side by side in each band, and bars that also share a `stack` share one slot, piled up. Only the top of a stack rounds its corners. Any mark can join them, such as a target `line`.",
      code: chartBarsCode,
      render: (h) => ChartBars(h, {}),
    },
    {
      id: "dots",
      title: "Dots",
      description:
        "A `dot` per row. `dodge` spreads the dots of one series that land on the same x side by side, so equal values stay countable. With `tooltip`, a chart of dots alone shows the one dot under a mouse, the nearest within its radius plus 8px, and the arrow keys step from dot to dot.",
      code: chartDotsCode,
      render: (h) => ChartDots(h, {}),
    },
    {
      id: "utility-marks",
      title: "Reference lines, error bars and bands",
      description:
        "`referenceLine` marks a value or a range on either axis, and an automatic axis widens to include it. `errorBar` draws a whisker from `low` to `high` per row, and `band` fills between `lower` and `upper`. A band's `series` names a `line` whose color it takes, and an error bar's names a `bar` whose x it takes. None takes a palette color, a legend item or a tooltip row.",
      code: chartUtilityMarksCode,
      render: (h) => ChartUtilityMarks(h, {}),
    },
    {
      id: "axes",
      title: "Axes and baselines",
      description:
        'Labels thin to fit the measured width, keeping the first and last. `yBaseline: "zero"` centers zero, where the bottom axis line moves. `showTicks` adds tick marks, and `showAxisLine` draws an edge.',
      code: chartAxesCode,
      render: (h) => ChartAxes(h, {}),
    },
    {
      id: "legend-formats",
      title: "Legend, title and formats",
      description:
        "`legend` lists each series on any side, and `title` and `subtitle` head the chart and name its image. `formatTick`, `formatXValue` and a mark's `formatValue` take a format from `chartFormat.ts`, such as `currency()` or `shortDate`. A visually hidden table carries the data for screen readers, up to 100 values.",
      code: chartLegendFormatsCode,
      render: (h) => ChartLegendFormats(h, {}),
    },
    {
      id: "intl-formats",
      title: "Time, size and number formats",
      description:
        "`dateTimeFormat` and `numberFormat` take `Intl` options, so `numberFormat({ maximumFractionDigits: 2 })` is a plain decimal, and `fileSize` writes bytes in decimal units. A time of day reads in the host's time zone unless `timeZone` names one, so set it when the server and the browser both render the chart.",
      code: chartIntlFormatsCode,
      render: (h) => ChartIntlFormats(h, {}),
    },
    {
      id: "press-point",
      title: "Pressing a point",
      description:
        "With `isPointPressable`, a click on a point's column, the stretch of x where it is the nearest, emits `PressedPoint` with the row's index in `data` and its x value. A parent maps it with `onEmit`, say to open the pressed collection's page. It works with or without `tooltip`; with it, Enter presses the point the arrow keys reached.",
      code: chartPressPointCode,
      render: (h) => ChartPressPoint(h, {}),
    },
  ],
};
