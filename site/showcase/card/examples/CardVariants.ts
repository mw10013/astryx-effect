import { Card, type CardVariant } from "astryx-effect/Card.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Text } from "astryx-effect/Text.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

const VARIANTS: readonly CardVariant[] = [
  "default",
  "muted",
  "transparent",
  "blue",
  "green",
  "orange",
  "purple",
  "red",
];

export const CardVariants = Html.component({
  name: "CardVariants",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    HStack(h, { gap: 3, wrap: "wrap", hAlign: "center" }).children(
      ...VARIANTS.map((variant) =>
        Card(h, { variant, width: 120, padding: 3 }).children(
          Text(h, { type: "label" }).children(variant),
        ),
      ),
    ),
});
