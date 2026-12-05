import { SegmentedControl } from "astryx-effect/SegmentedControl.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const SegmentedControlViewMessage = UiSchema.TaggedEnum({
  PickedView: { value: Schema.String },
});

export const SegmentedControlView = Html.component({
  name: "SegmentedControlView",
  model: Schema.Struct({ view: Schema.String }),
  message: SegmentedControlViewMessage,
}).make({
  init: () => ({ view: "list" }),
  update: ($, { value }) => $.evolve({ view: () => value }),
  view: (h, model) =>
    VStack(h, { gap: 3, hAlign: "center" }).children(
      SegmentedControl(
        h,
        {
          label: "View",
          props: { value: model.view },
          onEmit: {
            Picked: ({ value }) =>
              SegmentedControlViewMessage.PickedView({ value }),
          },
        },
        [
          { value: "list", label: "List" },
          { value: "grid", label: "Grid" },
          { value: "board", label: "Board" },
        ],
      ),
      Text(h, { type: "supporting" }).children(`Showing ${model.view}`),
    ),
});
