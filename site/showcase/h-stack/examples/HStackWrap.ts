import { Card } from "astryx-effect/Card.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Text } from "astryx-effect/Text.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

const TAGS = [
  "Effect",
  "StyleX",
  "Astryx",
  "Lucide",
  "TypeScript",
  "Vite",
  "Schema",
  "Html",
];

export const HStackWrap = Html.component({
  name: "HStackWrap",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    HStack(h, { gap: 2, wrap: "wrap", maxWidth: 280 }).children(
      ...TAGS.map((tag) =>
        Card(h, { variant: "blue", padding: 1 }).children(
          Text(h, { type: "label" }).children(tag),
        ),
      ),
    ),
});
