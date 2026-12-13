import { Chart } from "astryx-effect/Chart.ts";
import { dateTimeFormat, fileSize } from "astryx-effect/chartFormat.ts";
import { bar } from "astryx-effect/chartMarks.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

const TRANSFER = [
  {
    hour: "2024-06-03T08:00:00Z",
    uploaded: 420_000_000,
    downloaded: 310_000_000,
  },
  {
    hour: "2024-06-03T09:00:00Z",
    uploaded: 1_380_000_000,
    downloaded: 940_000_000,
  },
  {
    hour: "2024-06-03T10:00:00Z",
    uploaded: 2_150_000_000,
    downloaded: 1_270_000_000,
  },
  {
    hour: "2024-06-03T11:00:00Z",
    uploaded: 1_920_000_000,
    downloaded: 1_610_000_000,
  },
  {
    hour: "2024-06-03T12:00:00Z",
    uploaded: 860_000_000,
    downloaded: 2_050_000_000,
  },
  {
    hour: "2024-06-03T13:00:00Z",
    uploaded: 1_640_000_000,
    downloaded: 1_180_000_000,
  },
];

/** Set `timeZone`, or the server and the browser can write different hours. */
const timeOfDay = dateTimeFormat({
  hour: "numeric",
  minute: "2-digit",
  timeZone: "UTC",
});

export const ChartIntlFormats = Html.component({
  name: "ChartIntlFormats",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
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
    }),
});
