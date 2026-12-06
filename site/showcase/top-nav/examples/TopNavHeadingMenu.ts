import { svg } from "astryx-effect/glyph.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { NavIcon } from "astryx-effect/NavIcon.ts";
import { TopNav } from "astryx-effect/TopNav.ts";
import { TopNavHeading } from "astryx-effect/TopNavHeading.ts";
import { TopNavItem } from "astryx-effect/TopNavItem.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import { LayoutGrid as GridSvg } from "lucide-static";

const Grid = svg(GridSvg);

export const TopNavHeadingMenu = Html.component({
  name: "TopNavHeadingMenu",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    TopNav(h, {
      heading: TopNavHeading(h, {
        heading: "Analytics",
        superheading: "Acme suite",
        logo: NavIcon(h, { icon: Icon(h, { icon: Grid, size: "sm" }) }),
        menu: {
          items: [
            { label: "Dashboard", href: "#dashboard" },
            {
              label: "Analytics",
              description: "Weekly reports",
              href: "#analytics",
            },
            { type: "divider" },
            { label: "All products", href: "#products" },
          ],
        },
      }),
      startContent: [
        TopNavItem(h, {
          label: "Overview",
          href: "#overview",
          isSelected: true,
        }),
        TopNavItem(h, { label: "Reports", href: "#reports" }),
      ],
    }),
});
