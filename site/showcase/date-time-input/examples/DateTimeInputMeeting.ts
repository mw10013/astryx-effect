import { DateTimeInput } from "astryx-effect/DateTimeInput.ts";
import * as DateTime from "effect/DateTime";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as TimeField from "effect/ui/kit/TimeField";
import * as UiSchema from "effect/ui/UiSchema";

const DateTimeInputMeetingMessage = UiSchema.TaggedEnum({
  Picked: { value: Schema.NullOr(Schema.DateTimeUtc) },
});

const TODAY = DateTime.makeUnsafe("2026-11-26T00:00:00Z");

export const DateTimeInputMeeting = Html.component({
  name: "DateTimeInputMeeting",
  model: Schema.Struct({ value: Schema.NullOr(Schema.DateTimeUtc) }),
  message: DateTimeInputMeetingMessage,
}).make({
  init: () => ({ value: DateTime.makeUnsafe("2026-12-03T10:30:00Z") }),
  update: ($, { value }) => $.evolve({ value: () => value }),
  view: (h, model) =>
    DateTimeInput(h, {
      label: "Meeting",
      description:
        model.value === null
          ? "No time yet"
          : `Stored as ${DateTime.formatIso(model.value)}`,
      hasClear: true,
      timeIncrement: 15,
      width: 440,
      props: {
        value: model.value,
        today: TODAY,
        min: TODAY,
        max: DateTime.makeUnsafe("2026-12-31T17:00:00Z"),
        now: TimeField.TimeOfDay.make("09:00"),
        invalid: model.value === null,
      },
      error: "Choose when the meeting starts",
      onEmit: {
        Picked: ({ value }) => DateTimeInputMeetingMessage.Picked({ value }),
      },
    }),
});
