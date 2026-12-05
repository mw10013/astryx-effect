import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

export const TextEmphasis = Html.component({
  name: "TextEmphasis",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    VStack(h, { gap: 2 }).children(
      Text(h, { weight: "normal" }).children("Normal weight"),
      Text(h, { weight: "medium" }).children("Medium weight"),
      Text(h, { weight: "semibold" }).children("Semibold weight"),
      Text(h, { weight: "bold" }).children("Bold weight"),
      Text(h, { color: "secondary" }).children("Secondary color"),
      Text(h, { color: "accent" }).children("Accent color"),
      Text(h, { color: "disabled" }).children("Disabled color"),
      Text(h, { hasStrikethrough: true }).children("$40.00"),
      Text(h, { hasTabularNumbers: true }).children("1,111.11 / 9,999.99"),
    ),
});
