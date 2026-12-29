import { Button } from "astryx-effect/Button.ts";
import { Chart } from "astryx-effect/Chart.ts";
import { streamGL } from "astryx-effect/chartMarks.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const Message = UiSchema.TaggedEnum({ AddedSample: {} });
const WINDOW = 12;
const sample = (minute: number) => ({
  minute,
  temperature: Math.round(64 + 8 * Math.sin(minute / 4) + (minute % 3)),
});

export const ChartGLStream = Html.component({
  name: "ChartGLStreamExample",
  model: Schema.Struct({ minute: Schema.Int }),
  message: Message,
}).make({
  init: () => ({ minute: WINDOW - 1 }),
  update: { AddedSample: ($) => $.evolve({ minute: (minute) => minute + 1 }) },
  view: (h, { minute }) =>
    h.div.children(
      Button(h, { label: "Add a sample", onPress: Message.AddedSample() }),
      Chart(h, {
        props: {
          title: "Server inlet temperature",
          subtitle: "Temperature in °F, sampled every minute",
          xKey: "minute",
          data: Array.from({ length: WINDOW }, (_, i) =>
            sample(minute - WINDOW + 1 + i),
          ),
          xDomain: [Math.max(0, minute - 19), Math.max(19, minute)],
          yDomain: [50, 80],
          series: [
            streamGL({ key: "temperature", bufferSize: WINDOW, lineWidth: 3 }),
          ],
          grid: {},
          axes: [{ position: "left" }, { position: "bottom" }],
        },
      }),
    ),
});
