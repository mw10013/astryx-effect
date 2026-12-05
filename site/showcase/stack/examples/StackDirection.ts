import { Card } from "astryx-effect/Card.ts";
import { makeSegmentedControl } from "astryx-effect/SegmentedControl.ts";
import { Stack } from "astryx-effect/Stack.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const Direction = Schema.Literals(["vertical", "horizontal"]);

const DirectionControl = makeSegmentedControl({ value: Direction });

const StackDirectionMessage = UiSchema.TaggedEnum({
  PickedDirection: { value: Direction },
});

export const StackDirection = Html.component({
  name: "StackDirection",
  model: Schema.Struct({ direction: Direction }),
  message: StackDirectionMessage,
}).make({
  init: () => ({ direction: "vertical" as const }),
  update: ($, { value }) => $.evolve({ direction: () => value }),
  view: (h, model) =>
    VStack(h, { gap: 4, hAlign: "center" }).children(
      DirectionControl(
        h,
        {
          label: "Direction",
          props: { value: model.direction },
          onEmit: {
            Picked: ({ value }) =>
              StackDirectionMessage.PickedDirection({ value }),
          },
        },
        [
          { value: "vertical", label: "Vertical" },
          { value: "horizontal", label: "Horizontal" },
        ],
      ),
      Stack(h, { direction: model.direction, gap: 2 }).children(
        ...["One", "Two", "Three"].map((label) =>
          Card(h, { variant: "blue", padding: 3 }).children(
            Text(h, { type: "label" }).children(label),
          ),
        ),
      ),
    ),
});
