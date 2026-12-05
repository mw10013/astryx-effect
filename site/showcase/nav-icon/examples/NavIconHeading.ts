import { svg } from "astryx-effect/glyph.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { NavIcon } from "astryx-effect/NavIcon.ts";
import { Text } from "astryx-effect/Text.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import { Sparkles as SparklesSvg } from "lucide-static";

const Sparkles = svg(SparklesSvg);

export const NavIconHeading = Html.component({
  name: "NavIconHeading",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    HStack(h, { gap: 2, vAlign: "center", hAlign: "center" }).children(
      NavIcon(h, { icon: Icon(h, { icon: Sparkles, size: "sm" }) }),
      Text(h, { weight: "semibold" }).children("AI Assistant"),
    ),
});
