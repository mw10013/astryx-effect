import { svg } from "astryx-effect/glyph.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { NavIcon } from "astryx-effect/NavIcon.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import {
  Code as CodeSvg,
  House as HouseSvg,
  Rocket as RocketSvg,
  Sparkles as SparklesSvg,
} from "lucide-static";

const Code = svg(CodeSvg);
const House = svg(HouseSvg);
const Rocket = svg(RocketSvg);
const Sparkles = svg(SparklesSvg);

const ICONS = [Sparkles, House, Rocket, Code];

export const NavIconMarks = Html.component({
  name: "NavIconMarks",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    HStack(h, { gap: 4, hAlign: "center" }).children(
      ...ICONS.map((icon) =>
        NavIcon(h, { icon: Icon(h, { icon, size: "sm" }) }),
      ),
    ),
});
