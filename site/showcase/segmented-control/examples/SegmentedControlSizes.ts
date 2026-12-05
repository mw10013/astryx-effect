import { SegmentedControl } from "astryx-effect/SegmentedControl.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const SegmentedControlSizesMessage = UiSchema.TaggedEnum({
  PickedRange: { value: Schema.String },
});

const RANGES = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
];

export const SegmentedControlSizes = Html.component({
  name: "SegmentedControlSizes",
  model: Schema.Struct({ range: Schema.String }),
  message: SegmentedControlSizesMessage,
}).make({
  init: () => ({ range: "week" }),
  update: ($, { value }) => $.evolve({ range: () => value }),
  view: (h, model) =>
    VStack(h, { gap: 4, width: 360 }).children(
      (["sm", "md", "lg"] as const).map((size) =>
        SegmentedControl(
          h,
          {
            key: size,
            label: `Range, size ${size}`,
            size,
            props: { value: model.range },
            onEmit: {
              Picked: ({ value }) =>
                SegmentedControlSizesMessage.PickedRange({ value }),
            },
          },
          RANGES,
        ),
      ),
      SegmentedControl(
        h,
        {
          key: "fill",
          label: "Range, filling its row",
          layout: "fill",
          props: { value: model.range },
          onEmit: {
            Picked: ({ value }) =>
              SegmentedControlSizesMessage.PickedRange({ value }),
          },
        },
        RANGES,
      ),
    ),
});
