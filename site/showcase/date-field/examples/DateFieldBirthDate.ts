import { DateField } from "astryx-effect/DateField.ts";
import * as DateTime from "effect/DateTime";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const TODAY = DateTime.makeUnsafe("2026-11-26");

const BirthDate = Schema.NullOr(Schema.DateTimeUtc);

const DateFieldBirthDateMessage = UiSchema.TaggedEnum({
  CommittedDate: { date: BirthDate },
});

export const DateFieldBirthDate = Html.component({
  name: "DateFieldBirthDate",
  model: Schema.Struct({ date: BirthDate }),
  message: DateFieldBirthDateMessage,
}).make({
  init: () => ({ date: null }),
  update: ($, { date }) => $.evolve({ date: () => date }),
  view: (h, { date }) =>
    DateField(h, {
      label: "Birth date",
      description:
        date === null
          ? "No date yet"
          : `Stored as ${DateTime.formatIsoDateUtc(date)}`,
      autoComplete: "bday",
      width: 240,
      props: {
        value: date,
        invalid: date !== null && DateTime.isGreaterThan(date, TODAY),
      },
      error: "Enter a date in the past",
      onEmit: {
        Committed: (event) =>
          DateFieldBirthDateMessage.CommittedDate({ date: event.date }),
      },
    }),
});
