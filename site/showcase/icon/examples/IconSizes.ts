import { svg } from "astryx-effect/glyph.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import { Star as StarSvg } from "lucide-static";

const Star = svg(StarSvg);

export const IconSizes = Html.component({
  name: "IconSizes",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    HStack(h, { gap: 4, vAlign: "center" }).children(
      Icon(h, { icon: Star, size: "xsm" }),
      Icon(h, { icon: Star, size: "sm" }),
      Icon(h, { icon: Star, size: "md" }),
      Icon(h, { icon: Star, size: "lg" }),
    ),
});
