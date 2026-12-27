import { Chart } from "astryx-effect/Chart.ts";
import { dateTimeFormat, fileSize } from "astryx-effect/chartFormat.ts";
import { bar } from "astryx-effect/chartMarks.ts";
import type * as Html from "effect/ui/html/Html";

const TRANSFER = [
  { hour: "2024-06-03T08:00:00Z", uploaded: 420e6, downloaded: 310e6 },
  { hour: "2024-06-03T09:00:00Z", uploaded: 1380e6, downloaded: 940e6 },
  { hour: "2024-06-03T10:00:00Z", uploaded: 2150e6, downloaded: 1270e6 },
  { hour: "2024-06-03T11:00:00Z", uploaded: 1920e6, downloaded: 1610e6 },
  { hour: "2024-06-03T12:00:00Z", uploaded: 860e6, downloaded: 2050e6 },
  { hour: "2024-06-03T13:00:00Z", uploaded: 1640e6, downloaded: 1180e6 },
];

/** Set `timeZone`, or the server and the browser can write different hours. */
const timeOfDay = dateTimeFormat({
  hour: "numeric",
  minute: "2-digit",
  timeZone: "UTC",
});

export const ChartIntlFormats = <M>(h: Html.H<M>) =>
  Chart(h, {
    props: {
      data: TRANSFER,
      xKey: "hour",
      series: [
        bar("uploaded", { formatValue: fileSize }),
        bar("downloaded", { formatValue: fileSize }),
      ],
      height: 260,
      grid: {},
      axes: [
        { position: "bottom", formatTick: timeOfDay },
        { position: "left", formatTick: fileSize },
      ],
      formatXValue: timeOfDay,
      legend: { position: "top", alignment: "end" },
      title: "Transfer by hour",
      subtitle: "Bytes each way, hourly in UTC",
      tooltip: true,
    },
  });
