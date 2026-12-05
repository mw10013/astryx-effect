import { Button } from "astryx-effect/Button.ts";
import { Card } from "astryx-effect/Card.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

const ALIGNMENTS = ["start", "center", "end", "stretch"] as const;

export const VStackAlignment = Html.component({
  name: "VStackAlignment",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    HStack(h, { gap: 3, wrap: "wrap", hAlign: "center" }).children(
      ...ALIGNMENTS.map((hAlign) =>
        VStack(h, { gap: 1 }).children(
          Text(h, { type: "supporting" }).children(hAlign),
          Card(h, { padding: 2, width: 140 }).children(
            VStack(h, { hAlign, gap: 2 }).children(
              Button(h, { label: "Save", size: "sm" }),
              Button(h, { label: "Save as", size: "sm" }),
            ),
          ),
        ),
      ),
    ),
});
