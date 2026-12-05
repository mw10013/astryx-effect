import { SegmentedControl } from "astryx-effect/SegmentedControl.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const SegmentedControlDisabledMessage = UiSchema.TaggedEnum({
  PickedQuality: { value: Schema.String },
});

export const SegmentedControlDisabled = Html.component({
  name: "SegmentedControlDisabled",
  model: Schema.Struct({ quality: Schema.String }),
  message: SegmentedControlDisabledMessage,
}).make({
  init: () => ({ quality: "high" }),
  update: ($, { value }) => $.evolve({ quality: () => value }),
  view: (h, model) =>
    VStack(h, { gap: 4, hAlign: "center" }).children(
      SegmentedControl(
        h,
        {
          key: "quality",
          label: "Quality",
          props: { value: model.quality },
          onEmit: {
            Picked: ({ value }) =>
              SegmentedControlDisabledMessage.PickedQuality({ value }),
          },
        },
        [
          { value: "low", label: "Low" },
          { value: "high", label: "High" },
          { value: "original", label: "Original", disabled: true },
        ],
      ),
      SegmentedControl(
        h,
        {
          key: "format",
          label: "Format",
          disabledMessage: "Only one format is available",
          props: { value: "png", disabled: true },
        },
        [
          { value: "png", label: "PNG" },
          { value: "jpeg", label: "JPEG" },
        ],
      ),
    ),
});
