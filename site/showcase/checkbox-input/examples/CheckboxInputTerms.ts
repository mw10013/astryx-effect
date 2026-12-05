import { CheckboxInput } from "astryx-effect/CheckboxInput.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const CheckboxInputTermsMessage = UiSchema.TaggedEnum({
  ToggledTerms: { checked: Schema.Boolean },
});

export const CheckboxInputTerms = Html.component({
  name: "CheckboxInputTerms",
  model: Schema.Struct({ accepted: Schema.Boolean }),
  message: CheckboxInputTermsMessage,
}).make({
  init: () => ({ accepted: false }),
  update: ($, { checked }) => $.evolve({ accepted: () => checked }),
  view: (h, model) =>
    CheckboxInput(h, {
      label: "Accept the terms",
      description: "You can read them before you sign up",
      isRequired: true,
      status: model.accepted
        ? undefined
        : { type: "warning", message: "Accept the terms to continue" },
      props: { checked: model.accepted },
      onEmit: {
        Toggled: ({ checked }) =>
          CheckboxInputTermsMessage.ToggledTerms({ checked }),
      },
    }),
});
