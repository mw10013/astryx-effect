import { svg } from "astryx-effect/glyph.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { NavIcon } from "astryx-effect/NavIcon.ts";
import { SideNav } from "astryx-effect/SideNav.ts";
import { SideNavHeading } from "astryx-effect/SideNavHeading.ts";
import { SideNavItem } from "astryx-effect/SideNavItem.ts";
import { SideNavSection } from "astryx-effect/SideNavSection.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import {
  Building2 as BuildingSvg,
  Inbox as InboxSvg,
  Users as UsersSvg,
} from "lucide-static";

const Building = svg(BuildingSvg);
const Inbox = svg(InboxSvg);
const Users = svg(UsersSvg);

export const SideNavHeadingMenu = Html.component({
  name: "SideNavHeadingMenu",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    SideNav(h, {
      header: SideNavHeading(h, {
        heading: "Acme",
        subheading: "Owner",
        icon: NavIcon(h, { icon: Icon(h, { icon: Building, size: "sm" }) }),
        menu: {
          items: [
            { label: "Globex", description: "Member", href: "#globex" },
            { label: "Initech", description: "Owner", href: "#initech" },
            { type: "divider" },
            { label: "All organizations", href: "#organizations" },
          ],
        },
      }),
      children: SideNavSection(h, {
        title: "Acme",
        isHeaderHidden: true,
        children: [
          SideNavItem(h, { label: "Inbox", icon: Inbox, href: "#inbox" }),
          SideNavItem(h, { label: "Members", icon: Users, href: "#members" }),
        ],
      }),
    }),
});
