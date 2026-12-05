import { Slider } from "astryx-effect/Slider.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const SliderVolumeMessage = UiSchema.TaggedEnum({
  MovedVolume: { value: Schema.Number },
});

export const SliderVolume = Html.component({
  name: "SliderVolume",
  model: Schema.Struct({ volume: Schema.Number }),
  message: SliderVolumeMessage,
}).make({
  init: () => ({ volume: 40 }),
  update: ($, { value }) => $.evolve({ volume: () => value }),
  view: (h, model) =>
    Slider(h, {
      label: "Volume",
      description: "Hover or focus the thumb to see the value",
      width: 320,
      props: { value: model.volume, invalid: model.volume > 90 },
      error: "Loud enough to hurt your ears",
      onEmit: {
        Moved: ({ value }) =>
          typeof value === "number"
            ? SliderVolumeMessage.MovedVolume({ value })
            : undefined,
        Committed: () => undefined,
      },
    }),
});
