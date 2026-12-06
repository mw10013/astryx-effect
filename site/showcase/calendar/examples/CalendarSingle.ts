import { Calendar } from "astryx-effect/Calendar.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as DateTime from "effect/DateTime";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const CalendarSingleMessage = UiSchema.TaggedEnum({
  PickedDate: { date: Schema.DateTimeUtc },
  RequestedMonth: { month: Schema.DateTimeUtc },
});

export const CalendarSingle = Html.component({
  name: "CalendarSingle",
  model: Schema.Struct({
    date: Schema.NullOr(Schema.DateTimeUtc),
    month: Schema.DateTimeUtc,
  }),
  message: CalendarSingleMessage,
}).make({
  init: () => ({
    date: DateTime.makeUnsafe("2026-11-18T00:00:00Z"),
    month: DateTime.makeUnsafe("2026-11-01T00:00:00Z"),
  }),
  update: {
    PickedDate: ($, { date }) => $.evolve({ date: () => date }),
    RequestedMonth: ($, { month }) => $.evolve({ month: () => month }),
  },
  view: (h, model) =>
    VStack(h, { gap: 2, hAlign: "start" }).children(
      Calendar(h, {
        props: {
          value: model.date,
          month: model.month,
          today: DateTime.makeUnsafe("2026-11-26T00:00:00Z"),
        },
        onEmit: {
          Picked: ({ date }) => CalendarSingleMessage.PickedDate({ date }),
          RequestedMonth: ({ month }) =>
            CalendarSingleMessage.RequestedMonth({ month }),
        },
      }),
      Text(h, { type: "supporting" }).children(
        model.date === null
          ? "No date"
          : `Picked ${DateTime.formatIsoDateUtc(model.date)}`,
      ),
    ),
});
