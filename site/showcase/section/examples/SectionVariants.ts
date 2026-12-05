import { Card } from "astryx-effect/Card.ts";
import { Section } from "astryx-effect/Section.ts";
import { Text } from "astryx-effect/Text.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

export const SectionVariants = Html.component({
  name: "SectionVariants",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    Card(h, { width: 360 }).children(
      Section(
        h,
        { variant: "muted", dividers: ["bottom"] },
        Text(h, { type: "label" }).children("Muted, reaching the card's edges"),
      ),
      Section(
        h,
        { variant: "transparent" },
        Text(h).children("Transparent, the card's own background."),
      ),
      Section(
        h,
        { variant: "section", dividers: ["top"] },
        Text(h).children("Section, the surface background."),
      ),
    ),
});
