import { Center } from "astryx-effect/Center.ts";
import { svg } from "astryx-effect/glyph.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { Text } from "astryx-effect/Text.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import { Star as StarSvg } from "lucide-static";

const Star = svg(StarSvg);

export const CenterInline = Html.component({
  name: "CenterInline",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    Text(h, { as: "div" }).children(
      "Starred ",
      Center(h, { isInline: true, width: 24, height: 24 }).children(
        Icon(h, { icon: Star, size: "sm", color: "warning" }),
      ),
      " items stay at the top of the list.",
    ),
});
