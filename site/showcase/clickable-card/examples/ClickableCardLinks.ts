import { ClickableCard } from "astryx-effect/ClickableCard.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

export const ClickableCardLinks = Html.component({
  name: "ClickableCardLinks",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    HStack(h, { gap: 3, wrap: "wrap", hAlign: "center" }).children(
      ClickableCard(
        h,
        { label: "Card", href: "#/card", width: 200, elevation: "low" },
        VStack(h, { gap: 1 }).children(
          Text(h, { type: "label" }).children("Card"),
          Text(h, { type: "supporting" }).children("A static container."),
        ),
      ),
      ClickableCard(
        h,
        { label: "Link", href: "#/link", width: 200, variant: "muted" },
        VStack(h, { gap: 1 }).children(
          Text(h, { type: "label" }).children("Link"),
          Text(h, { type: "supporting" }).children("Inline navigation."),
        ),
      ),
      ClickableCard(
        h,
        { label: "Archive", href: "#/archive", width: 200, isDisabled: true },
        VStack(h, { gap: 1 }).children(
          Text(h, { type: "label" }).children("Archive"),
          Text(h, { type: "supporting" }).children("Not available yet."),
        ),
      ),
    ),
});
