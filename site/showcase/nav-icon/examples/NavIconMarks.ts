import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { NavIcon } from "astryx-effect/NavIcon.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import { Code, House, Rocket, Sparkles } from "lucide";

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
