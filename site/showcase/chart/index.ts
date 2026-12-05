import type { Showcase } from "#site/showcase.ts";

import { ChartAxes } from "./examples/ChartAxes.ts";
import chartAxesCode from "./examples/ChartAxes.ts?raw";
import { ChartCurves } from "./examples/ChartCurves.ts";
import chartCurvesCode from "./examples/ChartCurves.ts?raw";
import { ChartLines } from "./examples/ChartLines.ts";
import chartLinesCode from "./examples/ChartLines.ts?raw";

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
        "Each `line()` takes the next color of the categorical palette. Categories put x on a band scale, each value at its band's center; `grid` and `axes` take `ChartGrid`'s and `ChartAxis`'s props.",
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
      id: "axes",
      title: "Axes and baselines",
      description:
        'Labels thin to fit the measured width, keeping the first and last. `yBaseline: "zero"` centers zero, where the bottom axis line moves. `showTicks` adds tick marks, and `showAxisLine` draws an edge.',
      code: chartAxesCode,
      render: (h) => ChartAxes(h, {}),
    },
  ],
};
