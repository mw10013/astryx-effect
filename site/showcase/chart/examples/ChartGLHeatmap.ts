import { Chart } from "astryx-effect/Chart.ts";
import { heatmapGL } from "astryx-effect/chartMarks.ts";
import type * as Html from "effect/ui/html/Html";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];
const SHIFTS = ["Morning", "Afternoon", "Night"];
const TICKETS = SHIFTS.flatMap((shift, row) =>
  DAYS.map((day, column) => ({
    day,
    shift,
    tickets: ((column * 17 + row * 11) % 40) + (2 - row) * 8,
  })),
);

export const ChartGLHeatmap = <M>(h: Html.H<M>) =>
  Chart(h, {
    props: {
      title: "Support tickets by shift",
      subtitle: "Darker cells mark shifts with more tickets",
      margin: { left: 76 },
      height: 220,
      data: [...TICKETS, { day: null, shift: "Unscheduled", tickets: 2 }],
      xKey: "day",
      tooltip: true,
      series: [
        heatmapGL({
          yKey: "shift",
          valueKey: "tickets",
          colorRange: ["#dbeafe", "#60a5fa", "#1e3a8a"],
          domain: [0, 60],
          cellGap: 2,
        }),
      ],
      axes: [{ position: "left" }, { position: "bottom" }],
    },
  });
