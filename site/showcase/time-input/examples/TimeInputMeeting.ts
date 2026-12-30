import { TimeInput } from "astryx-effect/TimeInput.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as TimeField from "effect/ui/kit/TimeField";
import * as UiSchema from "effect/ui/UiSchema";

const { TimeOfDay } = TimeField;

const TimeInputMeetingMessage = UiSchema.TaggedEnum({
  CommittedTime: { time: Schema.NullOr(TimeOfDay) },
});

const OPENS = TimeOfDay.make("08:00");
const CLOSES = TimeOfDay.make("18:00");

const errorOf = (time: TimeField.TimeOfDay | null) =>
  time === null
    ? "Choose a start time"
    : time < OPENS || time > CLOSES
      ? "Choose a time from 8 AM to 6 PM"
      : undefined;

export const TimeInputMeeting = Html.component({
  name: "TimeInputMeeting",
  model: Schema.Struct({ time: Schema.NullOr(TimeOfDay) }),
  message: TimeInputMeetingMessage,
}).make({
  init: () => ({ time: TimeOfDay.make("09:30") }),
  update: ($, { time }) => $.evolve({ time: () => time }),
  view: (h, model) => {
    const error = errorOf(model.time);
    return TimeInput(h, {
      presentation: "auto",
      nativePicker: "touch",
      label: "Starts at",
      description:
        model.time === null ? "No time yet" : `Stored as ${model.time}`,
      hasClear: true,
      hasAutoFocus: true,
      width: 240,
      props: { value: model.time, invalid: error !== undefined },
      error,
      onEmit: {
        Committed: ({ time }) =>
          TimeInputMeetingMessage.CommittedTime({ time }),
      },
    });
  },
});
