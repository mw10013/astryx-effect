import { Card } from "astryx-effect/Card.ts";
import {
  Layout,
  LayoutContent,
  LayoutHeader,
  LayoutPanel,
} from "astryx-effect/Layout.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

const PARAGRAPHS = Array.from(
  { length: 6 },
  (_, index) =>
    `Section ${String(index + 1)}. The header, the panel and the content line up to one 520px column, centered in the card, while the content's scroll bar stays at the card's edge.`,
);

export const LayoutContentWidth = Html.component({
  name: "LayoutContentWidth",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    Card(h, { padding: 0, width: "100%", maxWidth: 900, height: 320 }).children(
      Layout(h, {
        contentWidth: 520,
        header: LayoutHeader(
          h,
          { hasDivider: true, padding: 4 },
          Text(h, { type: "label", weight: "semibold" }).children("Guide"),
        ),
        start: LayoutPanel(h, { width: 140, padding: 4 }).children(
          Text(h, { type: "supporting", color: "secondary" }).children(
            "Contents",
          ),
        ),
        content: LayoutContent(h, { padding: 4, label: "Guide" })
          .attr("tabindex", "0")
          .children(
            VStack(h, { gap: 3 }).children(
              PARAGRAPHS.map((paragraph) =>
                Text(h, { type: "supporting" }).children(paragraph),
              ),
            ),
          ),
      }),
    ),
});
