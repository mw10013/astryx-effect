import { HStack } from "astryx-effect/HStack.ts";
import { RadioList } from "astryx-effect/RadioList.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const RadioListStatesMessage = UiSchema.TaggedEnum({
  PickedShipping: { value: Schema.String },
});

const SHIPPING = [
  { value: "standard", label: "Standard" },
  { value: "express", label: "Express" },
];

export const RadioListStates = Html.component({
  name: "RadioListStates",
  model: Schema.Struct({ shipping: Schema.NullOr(Schema.String) }),
  message: RadioListStatesMessage,
}).make({
  init: () => ({ shipping: null }),
  update: ($, { value }) => $.evolve({ shipping: () => value }),
  view: (h, model) =>
    HStack(h, { gap: 6, vAlign: "start", wrap: "wrap" }).children(
      RadioList(
        h,
        {
          key: "shipping",
          label: "Shipping",
          isRequired: true,
          width: 220,
          status:
            model.shipping === "express"
              ? { type: "success", message: "Arrives tomorrow" }
              : undefined,
          props: {
            value: model.shipping,
            invalid: model.shipping === null,
          },
          error: "Pick a shipping speed",
          onEmit: {
            Picked: ({ value }) =>
              RadioListStatesMessage.PickedShipping({ value }),
          },
        },
        SHIPPING,
      ),
      RadioList(
        h,
        {
          key: "locked",
          label: "Carrier",
          disabledMessage: "Set by your warehouse",
          width: 220,
          props: { value: "standard", disabled: true },
        },
        SHIPPING,
      ),
    ),
});
