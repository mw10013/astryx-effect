import { Button } from "astryx-effect/Button.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

export const VStackSection = Html.component({
  name: "VStackSection",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    VStack(h, { gap: 4, hAlign: "start", maxWidth: 320 }).children(
      VStack(h, { gap: 1 }).children(
        Text(h, { type: "large", as: "h3" }).children("Back up your stash"),
        Text(h, { type: "supporting" }).children(
          "Copies every folder to the cloud each night, and keeps thirty days of history.",
        ),
      ),
      Button(h, { label: "Turn on backups", variant: "primary" }),
    ),
});
