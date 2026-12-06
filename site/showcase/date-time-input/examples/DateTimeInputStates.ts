import { DateTimeInput } from "astryx-effect/DateTimeInput.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as DateTime from "effect/DateTime";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const DateTimeInputStatesMessage = UiSchema.TaggedEnum({
  Picked: { value: Schema.NullOr(Schema.DateTimeUtc) },
});

const TODAY = DateTime.makeUnsafe("2026-11-26T00:00:00Z");
const LAUNCH = DateTime.makeUnsafe("2026-11-27T21:15:00Z");

export const DateTimeInputStates = Html.component({
  name: "DateTimeInputStates",
  model: Schema.Struct({ value: Schema.NullOr(Schema.DateTimeUtc) }),
  message: DateTimeInputStatesMessage,
}).make({
  init: () => ({ value: LAUNCH }),
  update: ($, { value }) => $.evolve({ value: () => value }),
  view: (h, model) =>
    VStack(h, { gap: 4, hAlign: "start" }).children(
      DateTimeInput(h, {
        key: "launch",
        label: "Launch",
        size: "sm",
        width: 300,
        status: { type: "warning", message: "After hours" },
        props: { value: model.value, today: TODAY, hourCycle: "h23" },
        onEmit: {
          Picked: ({ value }) => DateTimeInputStatesMessage.Picked({ value }),
        },
      }),
      DateTimeInput(h, {
        key: "loading",
        label: "Saving",
        isLoading: true,
        width: 440,
        props: { value: LAUNCH, today: TODAY },
      }),
      DateTimeInput(h, {
        key: "disabled",
        label: "Locked",
        size: "lg",
        width: 440,
        props: { value: LAUNCH, today: TODAY, disabled: true },
      }),
    ),
});
