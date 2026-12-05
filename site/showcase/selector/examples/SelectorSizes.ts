import { Selector } from "astryx-effect/Selector.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as Select from "effect/ui/kit/Select";
import * as UiSchema from "effect/ui/UiSchema";

const Size = Schema.Literals(["sm", "md", "lg"]);

const FRUITS = [
  { value: "apple", label: "Apple" },
  { value: "pear", label: "Pear" },
  { value: "plum", label: "Plum" },
];

const SelectorSizesMessage = UiSchema.TaggedEnum({
  PickedFruit: { size: Size, value: Select.SelectValue },
});

export const SelectorSizes = Html.component({
  name: "SelectorSizes",
  model: Schema.Struct({
    sm: Select.SelectValue,
    md: Select.SelectValue,
    lg: Select.SelectValue,
  }),
  message: SelectorSizesMessage,
}).make({
  init: () => ({ sm: "apple", md: "pear", lg: "plum" }),
  update: ($, { size, value }) => ({ ...$.model, [size]: value }),
  view: (h, model) =>
    VStack(h, { gap: 4, width: 280 }).children(
      Size.literals.map((size) =>
        Selector(h, {
          key: size,
          label: `Size ${size}`,
          size,
          props: { items: FRUITS, value: model[size] },
          onEmit: {
            Picked: ({ value }) =>
              SelectorSizesMessage.PickedFruit({ size, value }),
          },
        }),
      ),
    ),
});
