import { Card, type CardElevation } from "astryx-effect/Card.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Text } from "astryx-effect/Text.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

const ELEVATIONS: readonly CardElevation[] = ["none", "low", "med", "high"];

export const CardElevations = Html.component({
  name: "CardElevations",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    HStack(h, { gap: 4, wrap: "wrap", hAlign: "center" }).children(
      ...ELEVATIONS.map((elevation) =>
        Card(h, { elevation, width: 120, padding: 4 }).children(
          Text(h, { type: "label" }).children(elevation),
        ),
      ),
    ),
});
