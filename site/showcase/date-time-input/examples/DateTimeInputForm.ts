import { Button } from "astryx-effect/Button.ts";
import {
  DateTimeEntryError,
  DateTimeInput,
} from "astryx-effect/DateTimeInput.ts";
import { FormLayout } from "astryx-effect/FormLayout.ts";
import { Text } from "astryx-effect/Text.ts";
import * as DateTime from "effect/DateTime";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as Form from "effect/ui/kit/Form";
import * as UiSchema from "effect/ui/UiSchema";

const DateTimeInputFormMessage = UiSchema.TaggedEnum({
  Picked: { value: Schema.NullOr(Schema.DateTimeUtc) },
  ChangedEntryError: { error: Schema.NullOr(DateTimeEntryError) },
  Submitted: {},
});

const TODAY = DateTime.makeUnsafe("2026-11-26T00:00:00Z");

export const DateTimeInputForm = Html.component({
  name: "DateTimeInputForm",
  model: Schema.Struct({
    value: Schema.NullOr(Schema.DateTimeUtc),
    entryError: Schema.NullOr(DateTimeEntryError),
    result: Schema.String,
  }),
  message: DateTimeInputFormMessage,
}).make({
  init: () => ({
    value: DateTime.makeUnsafe("2026-12-03T10:30:00Z"),
    entryError: null,
    result: "Not saved yet",
  }),
  update: {
    Picked: ($, { value }) => $.evolve({ value: () => value }),
    ChangedEntryError: ($, { error }) => $.evolve({ entryError: () => error }),
    Submitted: ($) => {
      const { value, entryError } = $.model;
      return $.evolve({
        result: () =>
          entryError === null
            ? `Saved ${value === null ? "no delivery" : DateTime.formatIso(value)}`
            : `Not saved: check the ${entryError.box} of the delivery`,
      });
    },
  },
  view: (h, model) =>
    Form.Form(h, {
      onEmit: { Submitted: () => DateTimeInputFormMessage.Submitted() },
      view: (form) =>
        form.root(h.form).children(
          FormLayout(h, {}, () => [
            DateTimeInput(h, {
              label: "Delivery",
              width: 440,
              props: {
                value: model.value,
                today: TODAY,
                min: TODAY,
                max: DateTime.makeUnsafe("2026-12-31T17:00:00Z"),
              },
              onEmit: {
                Picked: ({ value }) =>
                  DateTimeInputFormMessage.Picked({ value }),
              },
              onEntryErrorChange: (error) =>
                DateTimeInputFormMessage.ChangedEntryError({ error }),
            }),
            Button(h, {
              label: "Save",
              variant: "primary",
              props: { type: "submit" },
            }),
            Text(h, { type: "supporting" })
              .attr("role", "status")
              .children(model.result),
          ]),
        ),
    }),
});
