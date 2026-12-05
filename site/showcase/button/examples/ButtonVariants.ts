import { Button } from "astryx-effect/Button.ts";
import { HStack } from "astryx-effect/HStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

export const ButtonVariants = Html.component({
  name: "ButtonVariants",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    HStack(h, { gap: 2, wrap: "wrap" }).children(
      Button(h, { label: "Primary", variant: "primary" }),
      Button(h, { label: "Secondary", variant: "secondary" }),
      Button(h, { label: "Ghost", variant: "ghost" }),
      Button(h, { label: "Destructive", variant: "destructive" }),
    ),
});
