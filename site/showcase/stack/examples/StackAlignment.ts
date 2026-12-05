import { Card } from "astryx-effect/Card.ts";
import { Stack } from "astryx-effect/Stack.ts";
import { Text } from "astryx-effect/Text.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

export const StackAlignment = Html.component({
  name: "StackAlignment",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    Card(h, { padding: 2, width: 320 }).children(
      Stack(h, {
        direction: "horizontal",
        justify: "between",
        align: "center",
        gap: 2,
        minHeight: 96,
      }).children(
        Card(h, { variant: "blue", padding: 2 }).children(
          Text(h).children("Start"),
        ),
        Card(h, { variant: "blue", padding: 4 }).children(
          Text(h).children("Middle"),
        ),
        Card(h, { variant: "blue", padding: 2 }).children(
          Text(h).children("End"),
        ),
      ),
    ),
});
