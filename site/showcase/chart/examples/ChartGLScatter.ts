import { Chart } from "astryx-effect/Chart.ts";
import { dotGL, dotGLInteractive } from "astryx-effect/chartMarks.ts";
import { VStack } from "astryx-effect/VStack.ts";
import type * as Html from "effect/ui/html/Html";

const LATENCY = Array.from({ length: 48 }, (_, i) => ({
  requests: i * 20 + 100,
  east: Math.round(58 + i * 1.25 + ((i * 13) % 29)),
  west: Math.round(85 + i * 1.7 + ((i * 19) % 31)),
}));

const SERIES = [
  dotGL("east", { label: "US East" }),
  dotGLInteractive("west", { label: "US West", size: 8 }),
];

const scatter = <M>(h: Html.H<M>, title: string) =>
  Chart(h, {
    key: title,
    props: {
      title,
      data: LATENCY,
      xKey: "requests",
      xDomain: [0, 1100],
      yDomain: [40, 210],
      series: SERIES,
      legend: true,
      grid: {},
      axes: [{ position: "left" }, { position: "bottom" }],
    },
  });

export const ChartGLScatter = <M>(h: Html.H<M>) =>
  VStack(h, { gap: 4 }).children(
    scatter(h, "API latency under load"),
    h.div
      .style({ width: "72%" })
      .children(scatter(h, "API latency in a narrower card")),
  );
