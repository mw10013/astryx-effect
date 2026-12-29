import { Chart } from "astryx-effect/Chart.ts";
import { dotGL, dotGLInteractive } from "astryx-effect/chartMarks.ts";
import type * as Html from "effect/ui/html/Html";

const LATENCY = Array.from({ length: 48 }, (_, i) => ({
  requests: i * 20 + 100,
  east: Math.round(58 + i * 1.25 + ((i * 13) % 29)),
  west: Math.round(85 + i * 1.7 + ((i * 19) % 31)),
}));

export const ChartGLScatter = <M>(h: Html.H<M>) =>
  Chart(h, {
    props: {
      title: "API latency under load",
      subtitle: "Latency in milliseconds by requests per second",
      data: LATENCY,
      xKey: "requests",
      xDomain: [0, 1100],
      yDomain: [40, 210],
      series: [
        dotGL("east", { label: "US East" }),
        dotGLInteractive("west", { label: "US West", size: 8 }),
      ],
      legend: true,
      grid: {},
      axes: [{ position: "left" }, { position: "bottom" }],
    },
  });
