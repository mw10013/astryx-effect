import { DateTimeInput } from "astryx-effect/DateTimeInput.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as DateTime from "effect/DateTime";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as TimeField from "effect/ui/kit/TimeField";
import * as UiSchema from "effect/ui/UiSchema";

const { TimeOfDay } = TimeField;

const DateTimeInputStatesMessage = UiSchema.TaggedEnum({
  PickedDate: { date: Schema.NullOr(Schema.DateTimeUtc) },
  CommittedTime: { time: Schema.NullOr(TimeOfDay) },
  ClearedLaunch: {},
});

const TODAY = DateTime.makeUnsafe("2026-11-26T00:00:00Z");
const LAUNCH = {
  date: DateTime.makeUnsafe("2026-11-27T00:00:00Z"),
  time: TimeOfDay.make("21:15"),
};
const FIXED = {
  date: { value: LAUNCH.date, today: TODAY },
  time: { value: LAUNCH.time },
};

export const DateTimeInputStates = Html.component({
  name: "DateTimeInputStates",
  model: Schema.Struct({
    date: Schema.NullOr(Schema.DateTimeUtc),
    time: Schema.NullOr(TimeOfDay),
  }),
  message: DateTimeInputStatesMessage,
}).make({
  init: () => LAUNCH,
  update: {
    PickedDate: ($, { date }) => $.evolve({ date: () => date }),
    CommittedTime: ($, { time }) => $.evolve({ time: () => time }),
    ClearedLaunch: () => ({ date: null, time: null }),
  },
  view: (h, model) =>
    VStack(h, { gap: 4, hAlign: "start" }).children(
      DateTimeInput(h, {
        key: "launch",
        presentation: "auto",
        label: "Launch",
        size: "sm",
        width: 300,
        hasClear: true,
        status: { type: "warning", message: "After hours" },
        props: {
          date: { value: model.date, today: TODAY },
          time: { value: model.time, hourCycle: "h23" },
        },
        onEmit: {
          Picked: ({ date }) => DateTimeInputStatesMessage.PickedDate({ date }),
          Committed: ({ time }) =>
            DateTimeInputStatesMessage.CommittedTime({ time }),
          Cleared: () => DateTimeInputStatesMessage.ClearedLaunch(),
        },
      }),
      DateTimeInput(h, {
        key: "loading",
        label: "Saving",
        isLoading: true,
        width: 440,
        props: FIXED,
      }),
      DateTimeInput(h, {
        key: "disabled",
        label: "Locked",
        size: "lg",
        width: 440,
        props: { ...FIXED, disabled: true },
      }),
      DateTimeInput(h, {
        key: "read-only",
        label: "Announced",
        hasClear: true,
        width: 440,
        props: { ...FIXED, readOnly: true },
      }),
    ),
});
