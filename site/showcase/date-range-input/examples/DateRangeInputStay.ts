import { DateRangeInput } from "astryx-effect/DateRangeInput.ts";
import * as DateTime from "effect/DateTime";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const Range = Schema.Struct({
  start: Schema.DateTimeUtc,
  end: Schema.DateTimeUtc,
});

const DateRangeInputStayMessage = UiSchema.TaggedEnum({
  PickedRange: { range: Schema.NullOr(Range) },
});

const TODAY = DateTime.makeUnsafe("2026-11-26T00:00:00Z");
const after = (days: number) => DateTime.add(TODAY, { days });

export const DateRangeInputStay = Html.component({
  name: "DateRangeInputStay",
  model: Schema.Struct({ range: Schema.NullOr(Range) }),
  message: DateRangeInputStayMessage,
}).make({
  init: () => ({ range: { start: after(5), end: after(9) } }),
  update: ($, { range }) => $.evolve({ range: () => range }),
  view: (h, model) =>
    DateRangeInput(h, {
      label: "Stay",
      description:
        model.range === null
          ? "No dates yet"
          : `${DateTime.formatIsoDateUtc(model.range.start)} to ${DateTime.formatIsoDateUtc(model.range.end)}`,
      width: 300,
      minRangeSpan: 2,
      maxRangeSpan: 14,
      presets: [
        {
          label: "This weekend",
          getRange: () => ({ start: after(2), end: after(3) }),
        },
        {
          label: "Next week",
          getRange: () => ({ start: after(4), end: after(10) }),
        },
        {
          label: "Two weeks",
          getRange: () => ({ start: after(1), end: after(14) }),
        },
        {
          label: "A month",
          getRange: () => ({ start: after(1), end: after(30) }),
        },
      ],
      props: { value: model.range, today: TODAY, min: TODAY },
      onEmit: {
        Picked: ({ range }) => DateRangeInputStayMessage.PickedRange({ range }),
      },
    }),
});
