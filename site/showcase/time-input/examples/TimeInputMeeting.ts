import { TimeInput } from "astryx-effect/TimeInput.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as TimeField from "effect/ui/kit/TimeField";
import * as UiSchema from "effect/ui/UiSchema";

const { TimeOfDay } = TimeField;

const TimeInputMeetingMessage = UiSchema.TaggedEnum({
  CommittedTime: { time: Schema.NullOr(TimeOfDay) },
});

export const TimeInputMeeting = Html.component({
  name: "TimeInputMeeting",
  model: Schema.Struct({ time: Schema.NullOr(TimeOfDay) }),
  message: TimeInputMeetingMessage,
}).make({
  init: () => ({ time: TimeOfDay.make("09:30") }),
  update: ($, { time }) => $.evolve({ time: () => time }),
  view: (h, model) =>
    TimeInput(h, {
      label: "Starts at",
      description:
        model.time === null ? "No time yet" : `Stored as ${model.time}`,
      hasClear: true,
      width: 240,
      min: TimeOfDay.make("08:00"),
      max: TimeOfDay.make("18:00"),
      increment: 15,
      props: {
        value: model.time,
        now: TimeOfDay.make("12:00"),
        invalid: model.time === null,
      },
      error: "Choose a start time",
      onEmit: {
        Committed: ({ time }) =>
          TimeInputMeetingMessage.CommittedTime({ time }),
      },
    }),
});
