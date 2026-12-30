import { TimeInput } from "astryx-effect/TimeInput.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as TimeField from "effect/ui/kit/TimeField";
import * as UiSchema from "effect/ui/UiSchema";

const { TimeOfDay } = TimeField;

const TimeInputStatesMessage = UiSchema.TaggedEnum({
  CommittedTime: { time: Schema.NullOr(TimeOfDay) },
});

export const TimeInputStates = Html.component({
  name: "TimeInputStates",
  model: Schema.Struct({ time: Schema.NullOr(TimeOfDay) }),
  message: TimeInputStatesMessage,
}).make({
  init: () => ({ time: TimeOfDay.make("21:15:30") }),
  update: ($, { time }) => $.evolve({ time: () => time }),
  view: (h, model) =>
    VStack(h, { gap: 4, hAlign: "start" }).children(
      TimeInput(h, {
        key: "launch",
        presentation: "auto",
        label: "Launch",
        size: "sm",
        status: { type: "warning", message: "After hours" },
        props: { value: model.time, hourCycle: "h23", seconds: true },
        onEmit: {
          Committed: ({ time }) =>
            TimeInputStatesMessage.CommittedTime({ time }),
        },
      }),
      TimeInput(h, {
        key: "loading",
        label: "Saving",
        isLoading: true,
        props: { value: TimeOfDay.make("10:00") },
      }),
      TimeInput(h, {
        key: "disabled",
        label: "Locked",
        size: "lg",
        props: { value: TimeOfDay.make("10:00"), disabled: true },
      }),
    ),
});
