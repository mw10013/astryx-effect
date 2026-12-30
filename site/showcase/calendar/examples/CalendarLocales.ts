import { Calendar } from "astryx-effect/Calendar.ts";
import { DateInput } from "astryx-effect/DateInput.ts";
import { InternationalizationProvider } from "astryx-effect/InternationalizationProvider.ts";
import { TimeInput } from "astryx-effect/TimeInput.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as DateTime from "effect/DateTime";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as KitTime from "effect/ui/kit/TimeField";
import * as UiSchema from "effect/ui/UiSchema";

const today = DateTime.makeUnsafe("2026-08-10T00:00:00Z");
const Message = UiSchema.TaggedEnum({
  PickedDate: { date: Schema.NullOr(Schema.DateTimeUtc) },
  MovedMonth: { month: Schema.DateTimeUtc },
  PickedCalendarDay: { date: Schema.DateTimeUtc },
});

export const CalendarLocales = Html.component({
  name: "CalendarLocales",
  model: Schema.Struct({
    date: Schema.NullOr(Schema.DateTimeUtc),
    calendarDay: Schema.DateTimeUtc,
    month: Schema.DateTimeUtc,
  }),
  message: Message,
}).make({
  init: () => ({ date: today, calendarDay: today, month: today }),
  update: {
    PickedDate: ($, { date }) => $.evolve({ date: () => date }),
    MovedMonth: ($, { month }) => $.evolve({ month }),
    PickedCalendarDay: ($, { date }) => $.evolve({ calendarDay: date }),
  },
  view: (h, model) =>
    VStack(h, { gap: 4 }).children(
      InternationalizationProvider(h, {
        key: "french",
        locale: "fr-FR",
        view: (h) =>
          DateInput(h, {
            label: "Date de départ",
            presentation: "auto",
            props: { value: model.date, today },
            onEmit: { Picked: ({ date }) => Message.PickedDate({ date }) },
          }),
      }),
      InternationalizationProvider(h, {
        key: "arabic",
        locale: "ar-SA",
        view: (h) =>
          VStack(h, { gap: 4 }).children(
            Calendar(h, {
              props: { value: model.calendarDay, month: model.month, today },
              onEmit: {
                Picked: ({ date }) => Message.PickedCalendarDay({ date }),
                RequestedMonth: ({ month }) => Message.MovedMonth({ month }),
              },
            }),
            TimeInput(h, {
              label: "وقت المغادرة",
              presentation: "sheet",
              props: {
                value: KitTime.TimeOfDay.make("13:30"),
                hourCycle: "h23",
              },
            }),
          ),
      }),
    ),
});
