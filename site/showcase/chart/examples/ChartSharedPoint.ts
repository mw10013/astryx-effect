import { Chart } from "astryx-effect/Chart.ts";
import { area } from "astryx-effect/chartMarks.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const MONTHS = [
  { month: "Jan", orders: 310, returns: 24 },
  { month: "Feb", orders: 280, returns: 31 },
  { month: "Mar", orders: 365, returns: 22 },
  { month: "Apr", orders: 402, returns: 28 },
  { month: "May", orders: 388, returns: 41 },
  { month: "Jun", orders: 455, returns: 35 },
];

const ChartSharedPointMessage = UiSchema.TaggedEnum({
  PointedAt: { month: Schema.NullOr(Schema.Int) },
});

export const ChartSharedPoint = Html.component({
  name: "ChartSharedPoint",
  model: Schema.Struct({ month: Schema.NullOr(Schema.Int) }),
  message: ChartSharedPointMessage,
}).make({
  init: () => ({ month: null }),
  update: ($, { month }) => $.evolve({ month: () => month }),
  view: (h, model) =>
    VStack(h, { gap: 4 }).children(
      ...(["orders", "returns"] as const).map((key) =>
        Chart(h, {
          key,
          props: {
            title: key === "orders" ? "Orders" : "Returns",
            data: MONTHS,
            xKey: "month",
            series: [area(key, { gradient: true, stroke: true })],
            height: 160,
            axes: [{ position: "bottom" }, { position: "left", tickCount: 3 }],
            tooltip: true,
            activeIndex: model.month,
          },
          onEmit: {
            ChangedActive: ({ index }) =>
              ChartSharedPointMessage.PointedAt({ month: index }),
            PressedPoint: () => undefined,
          },
        }),
      ),
    ),
});
