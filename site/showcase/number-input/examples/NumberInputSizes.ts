import { NumberInput } from "astryx-effect/NumberInput.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const Size = Schema.Literals(["sm", "md", "lg"]);

const NumberInputSizesMessage = UiSchema.TaggedEnum({
  UpdatedValue: { size: Size, value: Schema.NullOr(Schema.Number) },
});

export const NumberInputSizes = Html.component({
  name: "NumberInputSizes",
  model: Schema.Struct({
    sm: Schema.NullOr(Schema.Number),
    md: Schema.NullOr(Schema.Number),
    lg: Schema.NullOr(Schema.Number),
  }),
  message: NumberInputSizesMessage,
}).make({
  init: () => ({ sm: 8, md: 256, lg: 1024 }),
  update: ($, { size, value }) => ({ ...$.model, [size]: value }),
  view: (h, model) =>
    VStack(h, { gap: 4, width: 240 }).children(
      Size.literals.map((size) =>
        NumberInput(h, {
          key: size,
          label: `Storage, size ${size}`,
          size,
          units: "GB",
          hasNumberSteppers: true,
          props: { value: model[size], min: 0, largeStep: 64 },
          onEmit: {
            Updated: ({ value }) =>
              NumberInputSizesMessage.UpdatedValue({ size, value }),
            Committed: () => undefined,
          },
        }),
      ),
    ),
});
