import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "Chart",
  description:
    "Marks drawn against one x and one y scale, with a grid behind them and axes on any edge. The server's HTML is already the chart: x is laid out in fractions of the plot until the chart measures its width, then in Astryx's pixels.",
  examples: [
    {
      id: "candlesticks",
      title: "Candlesticks and trend lines",
      description:
        "Candles show each session’s price range. The dashed three-session average joins the sessions with enough data to compute it.",
      file: "ChartCandlesticks",
    },
    {
      id: "lines",
      title: "Lines over categories",
      description:
        "Revenue draws first. Hover a month to see Cost first in the card. `tooltip.series` reuses the chart marks in the order you want to read them. Focus the chart and use the arrow keys, Home or End to explore the months.",
      file: "ChartLines",
    },
    {
      id: "profit",
      title: "Custom overlay and tooltip",
      description:
        "Hover a month or use the arrow keys to see the gap between revenue and cost. Define the chart once with `makeChart`. Its `renderOverlay` draws SVG in plot coordinates using the measured scales, series points, props and active target. Its `renderTooltip` receives the raw x value and each visible series’ raw `value` and formatted `text`. Return `null` to hide the card. Keyboard announcements still read the series values.",
      file: "ChartProfit",
    },
    {
      id: "curves",
      title: "Curves, dots and gaps",
      description:
        "Numbers put x on a linear scale with round ticks. `curve` joins the points, `dots` marks them, and a `null` value leaves a gap. `color` takes any CSS color, such as a data token.",
      file: "ChartCurves",
    },
    {
      id: "areas",
      title: "Stacked areas",
      description:
        "Areas that share a `stack` name pile up from zero, each on the one below. `gradient` fades the fill to transparent at the bottom; `stroke: false` drops the top edge.",
      file: "ChartAreas",
    },
    {
      id: "bars",
      title: "Stacked and grouped bars",
      description:
        "Bars need categories on x. Bars that share a `group` sit side by side in each band, and bars that also share a `stack` share one slot, piled up. Only the top of a stack rounds its corners. Any mark can join them, such as a target `line`.",
      file: "ChartBars",
    },
    {
      id: "dots",
      title: "Dots",
      description:
        "Scores below four appear in orange. For `dot` and `bar`, pass `data.map(...)` as `color` to choose a color per row. Blank or missing entries use the series palette color. `dodge` spreads the dots of one series that land on the same x side by side, so equal values stay countable. With `tooltip`, a chart of dots alone shows the one dot under a mouse, the nearest within its radius plus 8px, and the arrow keys step from dot to dot.",
      file: "ChartDots",
    },
    {
      id: "webgl-scatter",
      title: "WebGL scatter plot",
      description:
        "`dotGL` draws a series on the GPU. `dotGLInteractive` also enables the chart's tooltip by default. Hover a point or focus the chart and use the arrow keys to hear its value.",
      file: "ChartGLScatter",
    },
    {
      id: "webgl-heatmap",
      title: "WebGL heatmap",
      description:
        "`heatmapGL` gives each day and shift a band. Hover a cell or use the arrow keys to see its shift, day, and count. Records without a day or a shift are skipped.",
      file: "ChartGLHeatmap",
    },
    {
      id: "webgl-stream",
      title: "WebGL rolling window",
      description:
        "`streamGL` draws the last `bufferSize` samples from the chart's data. Add a sample to move the window. The axes stay fixed while the data fits within their explicit domains.",
      file: "ChartGLStream",
    },
    {
      id: "utility-marks",
      title: "Reference lines, error bars and bands",
      description:
        "`referenceLine` marks a value or a range on either axis, and an automatic axis widens to include it. `errorBar` draws a whisker from `low` to `high` per row, and `band` fills between `lower` and `upper`. A band's `series` names a `line` whose color it takes, and an error bar's names a `bar` whose x it takes. None takes a palette color, a legend item or a tooltip row.",
      file: "ChartUtilityMarks",
    },
    {
      id: "axes",
      title: "Axes and baselines",
      description:
        'Labels thin to fit the measured width, keeping the first and last. `yBaseline: "zero"` centers zero, where the bottom axis line moves. `showTicks` adds tick marks, and `showAxisLine` draws an edge.',
      file: "ChartAxes",
    },
    {
      id: "axis-titles",
      title: "Axis titles and sequential colors",
      description:
        "`bottomAxisTitle` and `leftAxisTitle` name the scales. Hover or tap a shortened weekday to read its full name. `sequentialChartColors` returns colors that follow the nearest theme. `getChartColors` resolves a specific theme and mode for uses that need concrete color values.",
      file: "ChartAxisTitles",
    },
    {
      id: "legend-formats",
      title: "Legend, title and formats",
      description:
        "`legend` lists each series on any side, and `title` and `subtitle` head the chart and name its image. `formatTick`, `formatXValue` and a mark's `formatValue` take a format from `chartFormat.ts`, such as `currency()` or `shortDate`. The dates here follow the provider’s Persian calendar. A visually hidden table carries the data for screen readers, up to 100 values.",
      file: "ChartLegendFormats",
    },
    {
      id: "intl-formats",
      title: "Time, size and number formats",
      description:
        "`dateTimeFormat` and `numberFormat` take `Intl` options, so `numberFormat({ maximumFractionDigits: 2 })` is a plain decimal, and `fileSize` writes bytes in decimal units. A time of day reads in the host's time zone unless `timeZone` names one, so set it when the server and the browser both render the chart.",
      file: "ChartIntlFormats",
    },
    {
      id: "press-point",
      title: "Pressing a point",
      description:
        "With `isPointPressable`, a click on a point's column, the stretch of x where it is the nearest, emits `PressedPoint` with the row's index in `data` and its x value. A parent maps it with `onEmit`, say to open the pressed collection's page. It works with or without `tooltip`; with it, Enter presses the point the arrow keys reached.",
      file: "ChartPressPoint",
    },
    {
      id: "shared-point",
      title: "Charts that share a point",
      description:
        "`ChangedActive` reports the row the pointer or the arrow keys reached, and `activeIndex` shows a row in a chart nobody points at. A parent that joins the two reads one month across every chart.",
      file: "ChartSharedPoint",
    },
  ],
};
