import { Button } from "astryx-effect/Button.ts";
import { Fieldset } from "astryx-effect/Fieldset.ts";
import { FormLayout } from "astryx-effect/FormLayout.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { TextInput } from "astryx-effect/TextInput.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as Form from "effect/ui/kit/Form";
import * as UiSchema from "effect/ui/UiSchema";

const FieldsetFormMessage = UiSchema.TaggedEnum({
  UpdatedCompany: { value: Schema.String },
  UpdatedTaxId: { value: Schema.String },
  UpdatedEmail: { value: Schema.String },
  SubmittedForm: {},
});

export const FieldsetForm = Html.component({
  name: "FieldsetForm",
  model: Schema.Struct({
    company: Schema.String,
    taxId: Schema.String,
    email: Schema.String,
    isSubmitted: Schema.Boolean,
  }),
  message: FieldsetFormMessage,
}).make({
  init: () => ({ company: "", taxId: "", email: "", isSubmitted: false }),
  update: {
    UpdatedCompany: ($, { value }) => $.evolve({ company: value }),
    UpdatedTaxId: ($, { value }) => $.evolve({ taxId: value }),
    UpdatedEmail: ($, { value }) => $.evolve({ email: value }),
    SubmittedForm: ($) => $.evolve({ isSubmitted: true }),
  },
  view: (h, model) =>
    Form.Form(h, {
      onEmit: () => FieldsetFormMessage.SubmittedForm(),
      view: (form) =>
        form.root(h.form).children(
          VStack(h, { gap: 6, width: "min(400px, 100%)" }).children(
            Fieldset(
              h,
              {
                label: "Billing details",
                description: "They appear on every invoice.",
              },
              [
                FormLayout(h, { direction: "horizontal" }).children(
                  TextInput(h, {
                    key: "company",
                    label: "Company",
                    isRequired: true,
                    props: {
                      value: model.company,
                      invalid: model.isSubmitted && model.company === "",
                    },
                    error: "Enter a company",
                    onUpdate: ({ value }) =>
                      FieldsetFormMessage.UpdatedCompany({ value }),
                  }),
                  TextInput(h, {
                    key: "tax-id",
                    label: "Tax ID",
                    isOptional: true,
                    props: { value: model.taxId },
                    onUpdate: ({ value }) =>
                      FieldsetFormMessage.UpdatedTaxId({ value }),
                  }),
                ),
                TextInput(h, {
                  key: "email",
                  label: "Invoice email",
                  type: "email",
                  isRequired: true,
                  props: {
                    value: model.email,
                    invalid: model.isSubmitted && model.email === "",
                  },
                  error: "Enter an email",
                  onUpdate: ({ value }) =>
                    FieldsetFormMessage.UpdatedEmail({ value }),
                }),
              ],
            ),
            HStack(h).children(
              Button(h, {
                label: "Save",
                variant: "primary",
                props: { type: "submit" },
              }),
            ),
          ),
        ),
    }),
});
