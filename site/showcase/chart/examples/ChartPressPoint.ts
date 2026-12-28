import { Chart } from "astryx-effect/Chart.ts";
import { ChartValue } from "astryx-effect/chartLayout.ts";
import { bar } from "astryx-effect/chartMarks.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const COLLECTIONS = [
  { collection: "Outerwear", items: 48 },
  { collection: "Footwear", items: 72 },
  { collection: "Knitwear", items: 35 },
  { collection: "Accessories", items: 90 },
];

const ChartPressPointMessage = UiSchema.TaggedEnum({
  PressedCollection: { collection: ChartValue },
});

export const ChartPressPoint = Html.component({
  name: "ChartPressPoint",
  model: Schema.Struct({ collection: ChartValue }),
  message: ChartPressPointMessage,
}).make({
  init: () => ({ collection: null }),
  update: ($, { collection }) => $.evolve({ collection: () => collection }),
  view: (h, model) =>
    VStack(h, { gap: 2 }).children(
      Chart(h, {
        props: {
          data: COLLECTIONS,
          xKey: "collection",
          series: [bar("items")],
          height: 220,
          axes: [{ position: "bottom" }, { position: "left" }],
          tooltip: true,
          isPointPressable: true,
        },
        onEmit: {
          ChangedActive: () => undefined,
          PressedPoint: ({ x }) =>
            ChartPressPointMessage.PressedCollection({ collection: x }),
        },
      }),
      Text(h, { type: "supporting" }).children(
        model.collection === null
          ? "Click a bar to open its collection."
          : `Opening ${String(model.collection)}`,
      ),
    ),
});
