import { Calendar } from "astryx-effect/Calendar.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as DateTime from "effect/DateTime";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const Stay = Schema.Struct({
  start: Schema.DateTimeUtc,
  end: Schema.DateTimeUtc,
});

const CalendarRangeMessage = UiSchema.TaggedEnum({
  PickedStay: { start: Schema.DateTimeUtc, end: Schema.DateTimeUtc },
  RequestedMonth: { month: Schema.DateTimeUtc },
});

export const CalendarRange = Html.component({
  name: "CalendarRange",
  model: Schema.Struct({
    stay: Schema.NullOr(Stay),
    month: Schema.DateTimeUtc,
  }),
  message: CalendarRangeMessage,
}).make({
  init: () => ({
    stay: {
      start: DateTime.makeUnsafe("2026-11-24T00:00:00Z"),
      end: DateTime.makeUnsafe("2026-11-28T00:00:00Z"),
    },
    month: DateTime.makeUnsafe("2026-11-01T00:00:00Z"),
  }),
  update: {
    PickedStay: ($, { start, end }) =>
      $.evolve({ stay: () => ({ start, end }) }),
    RequestedMonth: ($, { month }) => $.evolve({ month: () => month }),
  },
  view: (h, model) =>
    VStack(h, { gap: 2, hAlign: "start" }).children(
      Calendar(h, {
        mode: "range",
        maxRangeSpan: 14,
        props: {
          value: model.stay,
          month: model.month,
          months: 2,
          today: DateTime.makeUnsafe("2026-11-26T00:00:00Z"),
          min: DateTime.makeUnsafe("2026-11-26T00:00:00Z"),
        },
        onEmit: {
          Picked: ({ start, end }) =>
            CalendarRangeMessage.PickedStay({ start, end }),
          RequestedMonth: ({ month }) =>
            CalendarRangeMessage.RequestedMonth({ month }),
        },
      }),
      Text(h, { type: "supporting" }).children(
        model.stay === null
          ? "No stay"
          : `${DateTime.formatIsoDateUtc(model.stay.start)} to ${DateTime.formatIsoDateUtc(model.stay.end)}`,
      ),
    ),
});
