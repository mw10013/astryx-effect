import { InputGroup, InputGroupText } from "astryx-effect/InputGroup.ts";
import { TextInput } from "astryx-effect/TextInput.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const InputGroupPriceMessage = UiSchema.TaggedEnum({
  ChangedPrice: { value: Schema.String },
});

const isPrice = (value: string) => /^\d+(?:\.\d{1,2})?$/u.test(value.trim());

export const InputGroupPrice = Html.component({
  name: "InputGroupPrice",
  model: Schema.Struct({ price: Schema.String }),
  message: InputGroupPriceMessage,
}).make({
  init: () => ({ price: "24.00" }),
  update: ($, { value }) => $.evolve({ price: () => value }),
  view: (h, model) =>
    VStack(h, { width: 320 }).children(
      InputGroup(
        h,
        {
          label: "Price",
          description: "Before tax",
          isRequired: true,
          props: { invalid: !isPrice(model.price) },
          error: "Enter a price, such as 24.00",
        },
        (group) => [
          InputGroupText(h, { children: "$" }),
          TextInput(h, {
            label: "Amount",
            inputMode: "decimal",
            props: { value: model.price },
            onUpdate: ({ value }) =>
              InputGroupPriceMessage.ChangedPrice({ value }),
            inputGroup: group,
          }),
          InputGroupText(h, { children: "USD" }),
        ],
      ),
    ),
});
