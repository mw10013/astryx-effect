import { TextInput } from "astryx-effect/TextInput.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const TextInputNameMessage = UiSchema.TaggedEnum({
  ChangedName: { value: Schema.String },
});

export const TextInputName = Html.component({
  name: "TextInputName",
  model: Schema.Struct({ name: Schema.String }),
  message: TextInputNameMessage,
}).make({
  init: () => ({ name: "Ada Lovelace" }),
  update: ($, { value }) => $.evolve({ name: () => value }),
  view: (h, model) =>
    TextInput(h, {
      label: "Full name",
      description: "As it appears on your profile",
      isRequired: true,
      width: 320,
      props: { value: model.name, invalid: model.name.trim() === "" },
      error: "Enter a name",
      onUpdate: ({ value }) => TextInputNameMessage.ChangedName({ value }),
    }),
});
