import { NumberInput } from "astryx-effect/NumberInput.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const NumberInputSeatsMessage = UiSchema.TaggedEnum({
  UpdatedSeats: { value: Schema.NullOr(Schema.Number) },
});

export const NumberInputSeats = Html.component({
  name: "NumberInputSeats",
  model: Schema.Struct({ seats: Schema.NullOr(Schema.Number) }),
  message: NumberInputSeatsMessage,
}).make({
  init: () => ({ seats: 5 }),
  update: ($, { value }) => $.evolve({ seats: () => value }),
  view: (h, model) =>
    NumberInput(h, {
      label: "Seats",
      description: "Between 1 and 50",
      isRequired: true,
      hasNumberSteppers: true,
      width: 240,
      props: {
        value: model.seats,
        min: 1,
        max: 50,
        allowWheelScrub: true,
        invalid: model.seats === null,
      },
      error: "Enter a number of seats",
      onEmit: {
        Updated: ({ value }) => NumberInputSeatsMessage.UpdatedSeats({ value }),
        Committed: () => undefined,
      },
    }),
});
