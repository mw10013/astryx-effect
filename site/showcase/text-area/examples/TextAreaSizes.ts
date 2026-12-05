import { TextArea } from "astryx-effect/TextArea.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const Size = Schema.Literals(["sm", "md", "lg"]);

const TextAreaSizesMessage = UiSchema.TaggedEnum({
  ChangedValue: { size: Size, value: Schema.String },
});

export const TextAreaSizes = Html.component({
  name: "TextAreaSizes",
  model: Schema.Struct({
    sm: Schema.String,
    md: Schema.String,
    lg: Schema.String,
  }),
  message: TextAreaSizesMessage,
}).make({
  init: () => ({ sm: "Small", md: "Medium", lg: "Large" }),
  update: ($, { size, value }) => ({ ...$.model, [size]: value }),
  view: (h, model) =>
    VStack(h, { gap: 4, width: 360 }).children(
      Size.literals.map((size) =>
        TextArea(h, {
          key: size,
          label: `Size ${size}`,
          size,
          rows: 2,
          props: { value: model[size] },
          onUpdate: ({ value }) =>
            TextAreaSizesMessage.ChangedValue({ size, value }),
        }),
      ),
    ),
});
