import { Calendar } from "astryx-effect/Calendar.ts";
import { InternationalizationProvider } from "astryx-effect/InternationalizationProvider.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as DateTime from "effect/DateTime";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const range = Schema.Struct({
  start: Schema.DateTimeUtc,
  end: Schema.DateTimeUtc,
});
const Message = UiSchema.TaggedEnum({
  Picked: range.fields,
  MovedMonth: { month: Schema.DateTimeUtc },
});

const today = DateTime.makeUnsafe("2026-04-05T00:00:00Z");
const unavailable = DateTime.makeUnsafe("2026-03-21T00:00:00Z");

export const CalendarPersian = Html.component({
  name: "CalendarPersian",
  model: Schema.Struct({
    value: Schema.NullOr(range),
    month: Schema.DateTimeUtc,
  }),
  message: Message,
}).make({
  init: () => ({ month: today, value: null }),
  update: {
    Picked: ($, { start, end }) => $.evolve({ value: () => ({ start, end }) }),
    MovedMonth: ($, { month }) => $.evolve({ month }),
  },
  view: (h, model) =>
    InternationalizationProvider(h, {
      locale: "fa-IR",
      view: (h) =>
        VStack(h, { gap: 2, hAlign: "start" }).children(
          Calendar(h, {
            mode: "range",
            hasOutsideDays: false,
            props: {
              calendar: "persian",
              month: model.month,
              today,
              value: model.value,
            },
            dateConstraints: [
              (date) => !DateTime.Equivalence(date, unavailable),
            ],
            onEmit: {
              Picked: ({ start, end }) => Message.Picked({ start, end }),
              RequestedMonth: ({ month }) => Message.MovedMonth({ month }),
            },
          }),
          model.value !== null &&
            h.output
              .attr("dir", "ltr")
              .children(
                `${DateTime.formatIsoDateUtc(model.value.start)} – ${DateTime.formatIsoDateUtc(model.value.end)}`,
              ),
        ),
    }),
});
