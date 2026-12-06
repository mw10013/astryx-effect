import { Button } from "astryx-effect/Button.ts";
import { svg } from "astryx-effect/glyph.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { NavIcon } from "astryx-effect/NavIcon.ts";
import { TopNav } from "astryx-effect/TopNav.ts";
import { TopNavHeading } from "astryx-effect/TopNavHeading.ts";
import { TopNavItem } from "astryx-effect/TopNavItem.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import { Building2 as BuildingSvg } from "lucide-static";

const Building = svg(BuildingSvg);

export const TopNavBar = Html.component({
  name: "TopNavBar",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    TopNav(h, {
      label: "Main navigation",
      heading: TopNavHeading(h, {
        heading: "Saas",
        headingHref: "#home",
        logo: NavIcon(h, { icon: Icon(h, { icon: Building, size: "sm" }) }),
      }),
      startContent: TopNavItem(h, {
        label: "Organizations",
        href: "#organizations",
        isSelected: true,
      }),
      endContent: [
        TopNavItem(h, { label: "ada@example.com", href: "#account" }),
        Button(h, { label: "Sign out", variant: "ghost" }),
      ],
    }),
});
