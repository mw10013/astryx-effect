import { Slider } from "astryx-effect/Slider.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const SliderPriceRangeMessage = UiSchema.TaggedEnum({
  MovedPrice: { low: Schema.Number, high: Schema.Number },
  CommittedPrice: { low: Schema.Number, high: Schema.Number },
});

const price = (value: number) => `$${String(value)}`;

export const SliderPriceRange = Html.component({
  name: "SliderPriceRange",
  model: Schema.Struct({
    low: Schema.Number,
    high: Schema.Number,
    searched: Schema.String,
  }),
  message: SliderPriceRangeMessage,
}).make({
  init: () => ({ low: 200, high: 800, searched: "$200 – $800" }),
  update: {
    MovedPrice: ($, { low, high }) =>
      $.evolve({ low: () => low, high: () => high }),
    CommittedPrice: ($, { low, high }) =>
      $.evolve({ searched: () => `${price(low)} – ${price(high)}` }),
  },
  view: (h, model) =>
    Slider(h, {
      label: "Price",
      description: `Searching ${model.searched}`,
      valueDisplay: "text",
      formatValue: price,
      width: 360,
      props: {
        value: [model.low, model.high],
        max: 1000,
        step: 50,
        largeStep: 100,
        minStepsBetweenValues: 2,
      },
      onEmit: {
        Moved: ({ value }) =>
          typeof value === "number"
            ? undefined
            : SliderPriceRangeMessage.MovedPrice({
                low: value[0] ?? 0,
                high: value[1] ?? 0,
              }),
        Committed: ({ value }) =>
          typeof value === "number"
            ? undefined
            : SliderPriceRangeMessage.CommittedPrice({
                low: value[0] ?? 0,
                high: value[1] ?? 0,
              }),
      },
    }),
});
