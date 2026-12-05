import { Badge } from "astryx-effect/Badge.ts";
import { svg } from "astryx-effect/glyph.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import {
  BadgeCheck as BadgeCheckSvg,
  Clock as ClockSvg,
  Star as StarSvg,
} from "lucide-static";

const BadgeCheck = svg(BadgeCheckSvg);
const Clock = svg(ClockSvg);
const Star = svg(StarSvg);

export const BadgeIcon = Html.component({
  name: "BadgeIcon",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    HStack(h, { gap: 2, wrap: "wrap" }).children(
      Badge(h, {
        variant: "success",
        label: "Verified",
        icon: Icon(h, { icon: BadgeCheck, size: "sm" }),
      }),
      Badge(h, {
        variant: "purple",
        label: "Featured",
        icon: Icon(h, { icon: Star, size: "sm" }),
      }),
      Badge(h, {
        label: "Pending",
        icon: Icon(h, { icon: Clock, size: "sm" }),
      }),
    ),
});
