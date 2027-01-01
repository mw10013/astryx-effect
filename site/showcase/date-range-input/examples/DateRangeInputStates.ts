import { DateRangeInput } from "astryx-effect/DateRangeInput.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as DateTime from "effect/DateTime";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const Range = Schema.Struct({
  start: Schema.DateTimeUtc,
  end: Schema.DateTimeUtc,
});

const DateRangeInputStatesMessage = UiSchema.TaggedEnum({
  PickedRange: { range: Schema.NullOr(Range) },
});

const TODAY = DateTime.makeUnsafe("2026-11-26T00:00:00Z");
const WEEK = { start: TODAY, end: DateTime.add(TODAY, { days: 6 }) };

const isWeekday = (date: DateTime.Utc) => {
  const weekday = DateTime.getPartUtc(date, "weekDay");
  return weekday !== 0 && weekday !== 6;
};

export const DateRangeInputStates = Html.component({
  name: "DateRangeInputStates",
  model: Schema.Struct({ range: Schema.NullOr(Range) }),
  message: DateRangeInputStatesMessage,
}).make({
  init: () => ({ range: null }),
  update: ($, { range }) => $.evolve({ range: () => range }),
  view: (h, model) =>
    VStack(h, { gap: 4, hAlign: "start" }).children(
      DateRangeInput(h, {
        key: "sprint",
        label: "Sprint",
        size: "sm",
        dateConstraints: [isWeekday],
        status: { type: "warning", message: "Weekdays only" },
        props: { value: model.range, today: TODAY, months: 1 },
        onEmit: {
          Picked: ({ range }) =>
            DateRangeInputStatesMessage.PickedRange({ range }),
        },
      }),
      DateRangeInput(h, {
        key: "persian",
        label: "Persian dates",
        props: {
          calendar: "persian",
          value: model.range,
          today: TODAY,
          months: 1,
        },
        onEmit: {
          Picked: ({ range }) =>
            DateRangeInputStatesMessage.PickedRange({ range }),
        },
      }),
      DateRangeInput(h, {
        key: "loading",
        label: "Saving",
        isLoading: true,
        props: { value: WEEK, today: TODAY },
      }),
      DateRangeInput(h, {
        key: "read-only",
        label: "Booked",
        props: { value: WEEK, today: TODAY, readOnly: true },
      }),
      DateRangeInput(h, {
        key: "disabled",
        label: "Locked",
        size: "lg",
        props: { value: WEEK, today: TODAY, disabled: true },
      }),
    ),
});
