import { Card } from "astryx-effect/Card.ts";
import { Divider } from "astryx-effect/Divider.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

export const DividerVariants = Html.component({
  name: "DividerVariants",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    Card(h, { width: 320 }).children(
      VStack(h, { gap: 3 }).children(
        Text(h, { type: "label" }).children("Subtle"),
        Divider(h),
        Text(h, { type: "label" }).children("Strong"),
        Divider(h, { variant: "strong" }),
        Text(h, { type: "label" }).children("Full bleed"),
        Divider(h, { variant: "strong", isFullBleed: true }),
        Text(h, { type: "supporting" }).children(
          "The last line reaches past the card's padding to its edges.",
        ),
      ),
    ),
});
