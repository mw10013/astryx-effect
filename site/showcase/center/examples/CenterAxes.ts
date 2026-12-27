import { Card } from "astryx-effect/Card.ts";
import { Center } from "astryx-effect/Center.ts";
import { makeSegmentedControl } from "astryx-effect/SegmentedControl.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const Axis = Schema.Literals(["both", "horizontal", "vertical"]);
const AxisControl = makeSegmentedControl({ value: Axis });

const CenterAxesMessage = UiSchema.TaggedEnum({
  PickedAxis: { value: Axis },
});

export const CenterAxes = Html.component({
  name: "CenterAxes",
  model: Schema.Struct({ axis: Axis }),
  message: CenterAxesMessage,
}).make({
  init: () => ({ axis: "both" as const }),
  update: ($, { value }) => $.evolve({ axis: () => value }),
  view: (h, model) =>
    VStack(h, { gap: 4, hAlign: "center" }).children(
      AxisControl(
        h,
        {
          label: "Axis",
          props: { value: model.axis },
          onEmit: {
            Picked: ({ value }) => CenterAxesMessage.PickedAxis({ value }),
          },
        },
        [
          { value: "both", label: "Both" },
          { value: "horizontal", label: "Horizontal" },
          { value: "vertical", label: "Vertical" },
        ],
      ),
      Card(h, { padding: 0, width: 360 }).children(
        Center(h, { axis: model.axis, height: 160 }).children(
          Text(h, { type: "label" }).children(`Centered: ${model.axis}`),
        ),
      ),
    ),
});
