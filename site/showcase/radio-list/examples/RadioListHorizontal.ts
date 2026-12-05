import { RadioList } from "astryx-effect/RadioList.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const RadioListHorizontalMessage = UiSchema.TaggedEnum({
  PickedSize: { value: Schema.String },
});

export const RadioListHorizontal = Html.component({
  name: "RadioListHorizontal",
  model: Schema.Struct({ size: Schema.String }),
  message: RadioListHorizontalMessage,
}).make({
  init: () => ({ size: "m" }),
  update: ($, { value }) => $.evolve({ size: () => value }),
  view: (h, model) =>
    RadioList(
      h,
      {
        label: "Size",
        orientation: "horizontal",
        size: "sm",
        props: { value: model.size },
        onEmit: {
          Picked: ({ value }) =>
            RadioListHorizontalMessage.PickedSize({ value }),
        },
      },
      [
        { value: "s", label: "Small" },
        { value: "m", label: "Medium" },
        { value: "l", label: "Large" },
      ],
    ),
});
