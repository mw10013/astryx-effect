import { Card } from "astryx-effect/Card.ts";
import { Stack } from "astryx-effect/Stack.ts";
import { Text } from "astryx-effect/Text.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

export const StackScrollable = Html.component({
  name: "StackScrollable",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    Card(h, { padding: 0, width: 280 }).children(
      Stack(h, {
        gap: 2,
        padding: 3,
        height: 140,
        isScrollable: true,
      }).children(
        ...Array.from({ length: 12 }, (_, index) =>
          Text(h).children(`Item ${String(index + 1)}`),
        ),
      ),
    ),
});
