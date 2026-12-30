import { DateTimeInput } from "astryx-effect/DateTimeInput.ts";
import * as DateTime from "effect/DateTime";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as TimeField from "effect/ui/kit/TimeField";
import * as UiSchema from "effect/ui/UiSchema";

const { TimeOfDay, timeOfDayParts } = TimeField;

const DateTimeInputMeetingMessage = UiSchema.TaggedEnum({
  PickedDate: { date: Schema.NullOr(Schema.DateTimeUtc) },
  CommittedTime: { time: Schema.NullOr(TimeOfDay) },
  ClearedMeeting: {},
});

const TODAY = DateTime.makeUnsafe("2026-11-26T00:00:00Z");
const OPENS = TimeOfDay.make("08:00");
const CLOSES = TimeOfDay.make("18:00");

const isClosed = (time: TimeField.TimeOfDay) => time < OPENS || time > CLOSES;

const meetingOf = (
  date: DateTime.Utc | null,
  time: TimeField.TimeOfDay | null,
) => ({
  date,
  time,
  start:
    date === null || time === null || isClosed(time)
      ? null
      : DateTime.setPartsUtc(date, timeOfDayParts(time)),
});

export const DateTimeInputMeeting = Html.component({
  name: "DateTimeInputMeeting",
  model: Schema.Struct({
    date: Schema.NullOr(Schema.DateTimeUtc),
    time: Schema.NullOr(TimeOfDay),
    start: Schema.NullOr(Schema.DateTimeUtc),
  }),
  message: DateTimeInputMeetingMessage,
}).make({
  init: () =>
    meetingOf(
      DateTime.makeUnsafe("2026-12-03T00:00:00Z"),
      TimeOfDay.make("10:30"),
    ),
  update: {
    PickedDate: ($, { date }) => meetingOf(date, $.model.time),
    CommittedTime: ($, { time }) => meetingOf($.model.date, time),
    ClearedMeeting: () => meetingOf(null, null),
  },
  view: (h, model) =>
    DateTimeInput(h, {
      presentation: "auto",
      nativePicker: "touch",
      label: "Meeting",
      description:
        model.start === null
          ? "Nothing stored"
          : `Stored as ${DateTime.formatIso(model.start)}`,
      hasClear: true,
      timeOptionInterval: 30,
      width: 440,
      props: {
        date: {
          value: model.date,
          today: TODAY,
          min: TODAY,
          max: DateTime.makeUnsafe("2026-12-31T00:00:00Z"),
        },
        time: { value: model.time },
        invalid: model.start === null,
      },
      error:
        model.time !== null && isClosed(model.time)
          ? "Choose a time from 8 AM to 6 PM"
          : "Choose a day and a time",
      onEmit: {
        Picked: ({ date }) => DateTimeInputMeetingMessage.PickedDate({ date }),
        Committed: ({ time }) =>
          DateTimeInputMeetingMessage.CommittedTime({ time }),
        Cleared: () => DateTimeInputMeetingMessage.ClearedMeeting(),
      },
    }),
});
