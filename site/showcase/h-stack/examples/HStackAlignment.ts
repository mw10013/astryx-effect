import { Card } from "astryx-effect/Card.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

const ALIGNMENTS = ["start", "center", "end", "between", "evenly"] as const;

export const HStackAlignment = Html.component({
  name: "HStackAlignment",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    VStack(h, { gap: 3, width: 360 }).children(
      ...ALIGNMENTS.map((hAlign) =>
        VStack(h, { gap: 1 }).children(
          Text(h, { type: "supporting" }).children(hAlign),
          Card(h, { padding: 1 }).children(
            HStack(h, { hAlign, gap: 1 }).children(
              ...["A", "B", "C"].map((label) =>
                Card(h, { variant: "blue", padding: 1 }).children(
                  Text(h, { type: "label" }).children(label),
                ),
              ),
            ),
          ),
        ),
      ),
    ),
});
