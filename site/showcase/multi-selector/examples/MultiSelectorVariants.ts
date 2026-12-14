import { HStack } from "astryx-effect/HStack.ts";
import { MultiSelector } from "astryx-effect/MultiSelector.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const Variant = Schema.Literals(["input", "secondary", "ghost"]);

const SIZES = ["XS", "S", "M", "L", "XL"];

const MultiSelectorVariantsMessage = UiSchema.TaggedEnum({
  PickedSizes: { value: Schema.Array(Schema.String) },
});

export const MultiSelectorVariants = Html.component({
  name: "MultiSelectorVariants",
  model: Schema.Struct({ sizes: Schema.Array(Schema.String) }),
  message: MultiSelectorVariantsMessage,
}).make({
  init: () => ({ sizes: ["M"] }),
  update: ($, { value }) => $.evolve({ sizes: () => value }),
  view: (h, model) =>
    HStack(h, { gap: 4, vAlign: "end", wrap: "wrap" }).children(
      Variant.literals.map((variant) =>
        MultiSelector(h, {
          key: variant,
          label: `Sizes, ${variant}`,
          variant,
          size: "sm",
          startIcon: "funnel",
          options: SIZES,
          props: { value: model.sizes },
          onEmit: {
            Picked: ({ value }) =>
              MultiSelectorVariantsMessage.PickedSizes({ value }),
            Created: () => undefined,
          },
        }),
      ),
      MultiSelector(h, {
        key: "disabled",
        label: "Sizes, disabled",
        size: "sm",
        options: SIZES,
        props: { value: model.sizes, disabled: true },
      }),
    ),
});
