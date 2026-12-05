import { svg } from "astryx-effect/glyph.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { TopNavItem } from "astryx-effect/TopNavItem.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import {
  Bell as BellSvg,
  House as HouseSvg,
  Search as SearchSvg,
  Settings as SettingsSvg,
} from "lucide-static";

const Bell = svg(BellSvg);
const House = svg(HouseSvg);
const Search = svg(SearchSvg);
const Settings = svg(SettingsSvg);

export const TopNavItemIcons = Html.component({
  name: "TopNavItemIcons",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    HStack(h, { as: "nav", gap: 1, vAlign: "center" })
      .attr("aria-label", "Shortcuts")
      .children(
        TopNavItem(h, {
          label: "Home",
          href: "#home",
          icon: Icon(h, { icon: House, size: "sm" }),
          isSelected: true,
        }).attr("aria-current", "page"),
        TopNavItem(h, {
          label: "Settings",
          href: "#settings",
          icon: Icon(h, { icon: Settings, size: "sm" }),
        }),
        TopNavItem(h, {
          label: "Search",
          href: "#search",
          isIconOnly: true,
          icon: Icon(h, { icon: Search, size: "sm" }),
        }),
        TopNavItem(h, {
          label: "Notifications",
          href: "#notifications",
          isIconOnly: true,
          icon: Icon(h, { icon: Bell, size: "sm" }),
        }),
      ),
});
