import { Chart } from "astryx-effect/Chart.ts";
import { dot } from "astryx-effect/chartMarks.ts";
import type * as Html from "effect/ui/html/Html";

const RATINGS = [
  { release: "1.0", score: 3 },
  { release: "1.0", score: 4 },
  { release: "1.0", score: 4 },
  { release: "1.1", score: 4 },
  { release: "1.1", score: 5 },
  { release: "2.0", score: 2 },
  { release: "2.0", score: 5 },
  { release: "2.0", score: 5 },
  { release: "2.0", score: 5 },
];

export const ChartDots = <M>(h: Html.H<M>) =>
  Chart(h, {
    props: {
      data: RATINGS,
      xKey: "release",
      series: [
        dot("score", {
          dodge: true,
          radius: 5,
          color: RATINGS.map(({ score }) =>
            score < 4
              ? "var(--color-data-categorical-orange)"
              : "var(--color-data-categorical-blue)",
          ),
        }),
      ],
      height: 220,
      yDomain: [0, 6],
      grid: {},
      axes: [{ position: "bottom" }, { position: "left", tickCount: 6 }],
      tooltip: true,
    },
  });
