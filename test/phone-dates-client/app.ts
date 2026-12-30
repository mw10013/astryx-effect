import "@astryxdesign/core/reset.css";
import "@astryxdesign/core/astryx.css";
import * as DateTime from "effect/DateTime";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as KitTime from "effect/ui/kit/TimeField";
import * as UiSchema from "effect/ui/UiSchema";

import { DateInput } from "#astryx-effect/DateInput.ts";
import {
  DateRangeInput,
  DateRangeInputEvents,
} from "#astryx-effect/DateRangeInput.ts";
import { DateTimeInput } from "#astryx-effect/DateTimeInput.ts";
import { TimeInput } from "#astryx-effect/TimeInput.ts";
import { mount } from "#test/mount.ts";

const date = Schema.NullOr(Schema.DateTimeUtc);
const time = Schema.NullOr(KitTime.TimeOfDay);
const range = DateRangeInputEvents.cases.Picked.fields.range;
const today = DateTime.makeUnsafe("2026-06-01");
const params = new URLSearchParams(location.search);
const zonedDate = DateTime.makeZonedUnsafe("2026-06-12T15:00:00Z", {
  timeZone: "Asia/Tokyo",
});
const legacyNames = params.has("legacy");
const allowsDay = (day: DateTime.Utc) =>
  DateTime.formatIsoDateUtc(day) !== "2026-06-12";

const Message = UiSchema.TaggedEnum({
  Picked: { date },
  PickedRange: { range },
  Committed: { time },
});

const Page = Html.component({
  name: "PhoneDates",
  model: Schema.Struct({ date, time, range }),
  message: Message,
}).make({
  init: () => ({ date: today, time: null, range: null }),
  update: {
    Picked: ($, { date }) => $.evolve({ date }),
    PickedRange: ($, { range }) => $.evolve({ range }),
    Committed: ($, { time }) => $.evolve({ time }),
  },
  view: (h, model) =>
    h.form.attr("id", "dates").children(
      DateInput(h, {
        key: "date",
        label: "Reservation date",
        presentation: "auto",
        props: { value: model.date, today },
        onEmit: { Picked: Message.Picked },
      }),
      DateRangeInput(h, {
        key: "range",
        label: "Stay",
        presentation: "auto",
        props: { value: model.range, today },
        onEmit: { Picked: ({ range }) => Message.PickedRange({ range }) },
      }),
      DateTimeInput(h, {
        key: "datetime",
        label: "Appointment",
        presentation: "auto",
        nativePicker: params.has("sheet") ? "never" : "touch",
        dateConstraints: [allowsDay],
        props: {
          date: {
            value: params.has("zoned") ? zonedDate : model.date,
            today,
            name: legacyNames ? "legacy-date" : undefined,
            form: legacyNames ? "dates" : undefined,
            min: params.has("zoned") ? zonedDate : today,
            max: DateTime.makeUnsafe("2026-06-30"),
          },
          time: {
            value: model.time,
            seconds: true,
            name: legacyNames ? "legacy-time" : undefined,
            form: legacyNames ? "dates" : undefined,
          },
          name: legacyNames ? undefined : "appointment",
          required: true,
        },
        onEmit: {
          Picked: Message.Picked,
          Committed: Message.Committed,
          Cleared: () => Message.Picked({ date: null }),
        },
      }),
      TimeInput(h, {
        key: "time",
        label: "Departure time",
        presentation: "auto",
        props: { value: model.time, hourCycle: "h23", name: "departure" },
        onEmit: { Committed: Message.Committed },
      }),
      TimeInput(h, {
        key: "native-time",
        label: "Native time",
        nativePicker: "touch",
        props: { value: model.time, seconds: true, name: "native-time" },
        onEmit: { Committed: Message.Committed },
      }),
    ),
});
mount(Page);
