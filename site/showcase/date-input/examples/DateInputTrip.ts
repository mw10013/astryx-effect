import { DateInput } from "astryx-effect/DateInput.ts";
import * as DateTime from "effect/DateTime";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const DateInputTripMessage = UiSchema.TaggedEnum({
  PickedDate: { date: Schema.NullOr(Schema.DateTimeUtc) },
});

const TODAY = DateTime.makeUnsafe("2026-11-26T00:00:00Z");

export const DateInputTrip = Html.component({
  name: "DateInputTrip",
  model: Schema.Struct({ date: Schema.NullOr(Schema.DateTimeUtc) }),
  message: DateInputTripMessage,
}).make({
  init: () => ({ date: DateTime.makeUnsafe("2026-12-04T00:00:00Z") }),
  update: ($, { date }) => $.evolve({ date: () => date }),
  view: (h, model) =>
    DateInput(h, {
      presentation: "auto",
      label: "Departure",
      description:
        model.date === null
          ? "No date yet"
          : `Leaves ${DateTime.formatIsoDateUtc(model.date)}`,
      hasClear: true,
      width: 280,
      props: {
        value: model.date,
        today: TODAY,
        min: TODAY,
        invalid: model.date === null,
      },
      error: "Choose a departure date",
      onEmit: {
        Picked: ({ date }) => DateInputTripMessage.PickedDate({ date }),
      },
    }),
});
