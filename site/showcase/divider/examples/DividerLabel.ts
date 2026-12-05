import { Button } from "astryx-effect/Button.ts";
import { Card } from "astryx-effect/Card.ts";
import { Divider } from "astryx-effect/Divider.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

export const DividerLabel = Html.component({
  name: "DividerLabel",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    Card(h, { width: 320 }).children(
      VStack(h, { gap: 4, hAlign: "stretch" }).children(
        Button(h, { label: "Continue with email", variant: "primary" }),
        Divider(h, { label: "or" }),
        Button(h, { label: "Continue with a passkey" }),
      ),
    ),
});
