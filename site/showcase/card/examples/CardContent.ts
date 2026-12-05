import { Button } from "astryx-effect/Button.ts";
import { Card } from "astryx-effect/Card.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

export const CardContent = Html.component({
  name: "CardContent",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    Card(h, { width: 320 }).children(
      VStack(h, { gap: 4 }).children(
        VStack(h, { gap: 1 }).children(
          Text(h, { type: "label" }).children("Weekly report"),
          Text(h, { type: "supporting" }).children(
            "128 images added, 12 folders shared and 3 notes archived.",
          ),
        ),
        HStack(h, { gap: 2, hAlign: "end" }).children(
          Button(h, { label: "Dismiss", size: "sm", variant: "ghost" }),
          Button(h, { label: "Open", size: "sm", variant: "primary" }),
        ),
      ),
    ),
});
