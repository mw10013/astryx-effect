import { FormLayout } from "astryx-effect/FormLayout.ts";
import { Selector } from "astryx-effect/Selector.ts";
import { TextInput } from "astryx-effect/TextInput.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as Select from "effect/ui/kit/Select";
import * as UiSchema from "effect/ui/UiSchema";

const CURRENCIES = [
  { value: "usd", label: "US dollar" },
  { value: "eur", label: "Euro" },
  { value: "gbp", label: "Pound sterling" },
];

const FormLayoutSettingsMessage = UiSchema.TaggedEnum({
  ChangedStore: { value: Schema.String },
  ChangedEmail: { value: Schema.String },
  PickedCurrency: { value: Select.SelectValue },
});

export const FormLayoutSettings = Html.component({
  name: "FormLayoutSettings",
  model: Schema.Struct({
    store: Schema.String,
    email: Schema.String,
    currency: Select.SelectValue,
  }),
  message: FormLayoutSettingsMessage,
}).make({
  init: () => ({
    store: "Red Threads",
    email: "orders@example.com",
    currency: "usd",
  }),
  update: {
    ChangedStore: ($, { value }) => $.evolve({ store: () => value }),
    ChangedEmail: ($, { value }) => $.evolve({ email: () => value }),
    PickedCurrency: ($, { value }) => $.evolve({ currency: () => value }),
  },
  view: (h, model) =>
    FormLayout(h, { direction: "horizontal-labels" }).children(
      TextInput(h, {
        key: "store",
        label: "Store name",
        props: { value: model.store },
        onUpdate: ({ value }) =>
          FormLayoutSettingsMessage.ChangedStore({ value }),
      }),
      TextInput(h, {
        key: "email",
        label: "Order email",
        description: "Receipts and low-stock alerts go here",
        type: "email",
        props: { value: model.email, invalid: !model.email.includes("@") },
        error: "Enter an email address",
        onUpdate: ({ value }) =>
          FormLayoutSettingsMessage.ChangedEmail({ value }),
      }),
      Selector(h, {
        key: "currency",
        label: "Currency",
        props: { items: CURRENCIES, value: model.currency },
        onEmit: {
          Picked: ({ value }) =>
            FormLayoutSettingsMessage.PickedCurrency({ value }),
        },
      }),
    ),
});
