import { NumberInput } from "astryx-effect/NumberInput.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const NumberInputPriceMessage = UiSchema.TaggedEnum({
  UpdatedPrice: { value: Schema.NullOr(Schema.Number) },
  CommittedPrice: { value: Schema.NullOr(Schema.Number) },
});

export const NumberInputPrice = Html.component({
  name: "NumberInputPrice",
  model: Schema.Struct({
    price: Schema.NullOr(Schema.Number),
    saved: Schema.NullOr(Schema.Number),
  }),
  message: NumberInputPriceMessage,
}).make({
  init: () => ({ price: 1234.5, saved: 1234.5 }),
  update: {
    UpdatedPrice: ($, { value }) => $.evolve({ price: () => value }),
    CommittedPrice: ($, { value }) => $.evolve({ saved: () => value }),
  },
  view: (h, model) =>
    NumberInput(h, {
      label: "Price",
      description: `Saved: ${model.saved === null ? "none" : String(model.saved)}`,
      width: 240,
      hasClear: true,
      props: {
        value: model.price,
        min: 0,
        step: 0.5,
        locale: "en-US",
        format: { style: "currency", currency: "USD" },
      },
      onEmit: {
        Updated: ({ value }) => NumberInputPriceMessage.UpdatedPrice({ value }),
        Committed: ({ value }) =>
          NumberInputPriceMessage.CommittedPrice({ value }),
      },
    }),
});
