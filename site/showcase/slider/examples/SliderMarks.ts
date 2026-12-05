import { Slider } from "astryx-effect/Slider.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const SliderMarksMessage = UiSchema.TaggedEnum({
  MovedQuality: { value: Schema.Number },
});

const LABELS = ["Low", "Medium", "High", "Ultra"];

export const SliderMarks = Html.component({
  name: "SliderMarks",
  model: Schema.Struct({ quality: Schema.Number }),
  message: SliderMarksMessage,
}).make({
  init: () => ({ quality: 1 }),
  update: ($, { value }) => $.evolve({ quality: () => value }),
  view: (h, model) =>
    Slider(h, {
      label: "Quality",
      width: 320,
      formatValue: (value) => LABELS[value] ?? String(value),
      marks: LABELS.map((label, value) => ({ value, label })),
      props: { value: model.quality, max: 3 },
      onEmit: {
        Moved: ({ value }) =>
          typeof value === "number"
            ? SliderMarksMessage.MovedQuality({ value })
            : undefined,
        Committed: () => undefined,
      },
    }),
});
