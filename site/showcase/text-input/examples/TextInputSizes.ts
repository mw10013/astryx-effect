import { TextInput } from "astryx-effect/TextInput.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const Size = Schema.Literals(["sm", "md", "lg"]);

const TextInputSizesMessage = UiSchema.TaggedEnum({
  ChangedValue: { size: Size, value: Schema.String },
});

export const TextInputSizes = Html.component({
  name: "TextInputSizes",
  model: Schema.Struct({
    sm: Schema.String,
    md: Schema.String,
    lg: Schema.String,
  }),
  message: TextInputSizesMessage,
}).make({
  init: () => ({ sm: "Small", md: "Medium", lg: "Large" }),
  update: ($, { size, value }) => ({ ...$.model, [size]: value }),
  view: (h, model) =>
    VStack(h, { gap: 4, width: 320 }).children(
      Size.literals.map((size) =>
        TextInput(h, {
          key: size,
          label: `Size ${size}`,
          size,
          props: { value: model[size] },
          onUpdate: ({ value }) =>
            TextInputSizesMessage.ChangedValue({ size, value }),
        }),
      ),
    ),
});
