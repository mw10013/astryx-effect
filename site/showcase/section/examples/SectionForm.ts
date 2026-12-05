import { Button } from "astryx-effect/Button.ts";
import { Section } from "astryx-effect/Section.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

export const SectionForm = Html.component({
  name: "SectionForm",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    Section(
      h,
      { width: "100%", maxWidth: 480, padding: 6, paddingBlock: 10 },
      VStack(h, { gap: 4 }).children(
        Text(h, { type: "display-3", as: "h2" }).children("Contact us"),
        Text(h, { as: "p", color: "secondary" }).children(
          "A section with a width cap and more room above and below, as the contact form template draws it.",
        ),
        Button(h, { label: "Send a message", variant: "primary" }),
      ),
    ),
});
