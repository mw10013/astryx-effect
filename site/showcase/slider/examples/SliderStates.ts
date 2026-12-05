import { HStack } from "astryx-effect/HStack.ts";
import { Slider } from "astryx-effect/Slider.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const SliderStatesMessage = UiSchema.TaggedEnum({
  MovedLevel: { value: Schema.Number },
});

export const SliderStates = Html.component({
  name: "SliderStates",
  model: Schema.Struct({ level: Schema.Number }),
  message: SliderStatesMessage,
}).make({
  init: () => ({ level: 60 }),
  update: ($, { value }) => $.evolve({ level: () => value }),
  view: (h, model) =>
    HStack(h, { gap: 8, vAlign: "start" }).children(
      Slider(h, {
        key: "level",
        label: "Level",
        valueDisplay: "text",
        formatValue: (value) => `${String(value)}%`,
        props: { value: model.level, orientation: "vertical" },
        onEmit: {
          Moved: ({ value }) =>
            typeof value === "number"
              ? SliderStatesMessage.MovedLevel({ value })
              : undefined,
          Committed: () => undefined,
        },
      }),
      Slider(h, {
        key: "brightness",
        label: "Brightness",
        description: "Set by your display",
        width: 240,
        props: { value: 70, disabled: true },
      }),
    ),
});
