import { CheckboxList } from "astryx-effect/CheckboxList.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const CheckboxListToppingsMessage = UiSchema.TaggedEnum({
  UpdatedToppings: { value: Schema.Array(Schema.String) },
});

export const CheckboxListToppings = Html.component({
  name: "CheckboxListToppings",
  model: Schema.Struct({ toppings: Schema.Array(Schema.String) }),
  message: CheckboxListToppingsMessage,
}).make({
  init: () => ({ toppings: ["basil"] }),
  update: ($, { value }) => $.evolve({ toppings: () => value }),
  view: (h, model) =>
    CheckboxList(
      h,
      {
        label: "Toppings",
        description: `${String(model.toppings.length)} of 3 picked`,
        width: 320,
        props: { value: model.toppings, name: "topping" },
        onEmit: {
          Updated: ({ value }) =>
            CheckboxListToppingsMessage.UpdatedToppings({ value }),
        },
      },
      [
        {
          value: "basil",
          label: "Basil",
          description: "Fresh from the garden",
        },
        { value: "olives", label: "Olives", endContent: "+$1" },
        { value: "chili", label: "Chili flakes", endContent: "+$0.50" },
      ],
    ),
});
