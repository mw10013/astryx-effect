import { DateInput } from "astryx-effect/DateInput.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as DateTime from "effect/DateTime";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const DateInputStatesMessage = UiSchema.TaggedEnum({
  PickedDate: { date: Schema.NullOr(Schema.DateTimeUtc) },
});

const TODAY = DateTime.makeUnsafe("2026-11-26T00:00:00Z");

const isWeekday = (date: DateTime.Utc) => {
  const weekday = DateTime.getPartUtc(date, "weekDay");
  return weekday !== 0 && weekday !== 6;
};

export const DateInputStates = Html.component({
  name: "DateInputStates",
  model: Schema.Struct({ date: Schema.NullOr(Schema.DateTimeUtc) }),
  message: DateInputStatesMessage,
}).make({
  init: () => ({ date: null }),
  update: ($, { date }) => $.evolve({ date: () => date }),
  view: (h, model) =>
    VStack(h, { gap: 4, hAlign: "start" }).children(
      DateInput(h, {
        key: "meeting",
        label: "Meeting",
        size: "sm",
        dateConstraints: [isWeekday],
        status: { type: "warning", message: "Weekdays only" },
        props: { value: model.date, today: TODAY, months: 2 },
        onEmit: {
          Picked: ({ date }) => DateInputStatesMessage.PickedDate({ date }),
        },
      }),
      DateInput(h, {
        key: "loading",
        label: "Saving",
        isLoading: true,
        props: { value: TODAY, today: TODAY },
      }),
      DateInput(h, {
        key: "read-only",
        label: "Booked",
        hasClear: true,
        props: { value: TODAY, today: TODAY, readOnly: true },
      }),
      DateInput(h, {
        key: "disabled",
        label: "Locked",
        size: "lg",
        props: { value: TODAY, today: TODAY, disabled: true },
      }),
    ),
});
