import { Button } from "astryx-effect/Button.ts";
import { Card } from "astryx-effect/Card.ts";
import { Center } from "astryx-effect/Center.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

export const CenterPage = Html.component({
  name: "CenterPage",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    Center(h, { padding: 6, minHeight: 280, width: "100%" }).children(
      Card(h, { width: "100%", maxWidth: 320, padding: 6 }).children(
        VStack(h, { gap: 4 }).children(
          Text(h, { type: "display-3", as: "h2" }).children("Welcome back"),
          Text(h, { type: "supporting", as: "p" }).children(
            "A card centered in the page, as the login templates draw it.",
          ),
          Button(h, { label: "Continue", variant: "primary" }),
        ),
      ),
    ),
});
