import { Calendar } from "astryx-effect/Calendar.ts";
import * as DateTime from "effect/DateTime";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const CalendarOptionsMessage = UiSchema.TaggedEnum({
  PickedDate: { date: Schema.DateTimeUtc },
  RequestedMonth: { month: Schema.DateTimeUtc },
});

const isWeekday = (date: DateTime.Utc) => {
  const weekday = DateTime.getPartUtc(date, "weekDay");
  return weekday !== 0 && weekday !== 6;
};

export const CalendarOptions = Html.component({
  name: "CalendarOptions",
  model: Schema.Struct({
    date: Schema.NullOr(Schema.DateTimeUtc),
    month: Schema.DateTimeUtc,
  }),
  message: CalendarOptionsMessage,
}).make({
  init: () => ({
    date: null,
    month: DateTime.makeUnsafe("2026-11-01T00:00:00Z"),
  }),
  update: {
    PickedDate: ($, { date }) => $.evolve({ date: () => date }),
    RequestedMonth: ($, { month }) => $.evolve({ month: () => month }),
  },
  view: (h, model) =>
    Calendar(h, {
      hasWeekNumbers: true,
      hasOutsideDays: false,
      hasVariableRowCount: true,
      dateConstraints: [isWeekday],
      props: {
        value: model.date,
        month: model.month,
        today: DateTime.makeUnsafe("2026-11-26T00:00:00Z"),
        firstDayOfWeek: 1,
      },
      onEmit: {
        Picked: ({ date }) => CalendarOptionsMessage.PickedDate({ date }),
        RequestedMonth: ({ month }) =>
          CalendarOptionsMessage.RequestedMonth({ month }),
      },
    }),
});
