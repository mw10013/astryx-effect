import { Card } from "astryx-effect/Card.ts";
import { Grid } from "astryx-effect/Grid.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

const METRICS = [
  { label: "Revenue", value: "$48,210" },
  { label: "Orders", value: "1,284" },
  { label: "Visitors", value: "23,901" },
  { label: "Conversion", value: "5.4%" },
] as const;

export const GridResponsive = Html.component({
  name: "GridResponsive",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    Grid(h, {
      columns: { minWidth: 160, max: 4, repeat: "fit" },
      gap: 4,
      width: "100%",
    }).children(
      ...METRICS.map(({ label, value }) =>
        Card(h, { padding: 4 }).children(
          VStack(h, { gap: 1 }).children(
            Text(h, { type: "supporting" }).children(label),
            Text(h, { type: "display-3" }).children(value),
          ),
        ),
      ),
    ),
});
