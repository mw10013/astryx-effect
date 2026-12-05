import { svg } from "astryx-effect/glyph.ts";
import { SideNav } from "astryx-effect/SideNav.ts";
import { SideNavItem } from "astryx-effect/SideNavItem.ts";
import { Text } from "astryx-effect/Text.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import {
  Archive as ArchiveSvg,
  Inbox as InboxSvg,
  Send as SendSvg,
  Star as StarSvg,
} from "lucide-static";

const Archive = svg(ArchiveSvg);
const Inbox = svg(InboxSvg);
const Send = svg(SendSvg);
const Star = svg(StarSvg);

export const SideNavIcons = Html.component({
  name: "SideNavIcons",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    SideNav(h, {
      header: Text(h, { type: "label", weight: "semibold" }).children("Mail"),
      footer: Text(h, { type: "supporting", color: "secondary" }).children(
        "2.1 GB of 15 GB used",
      ),
      children: [
        SideNavItem(h, {
          label: "Inbox",
          href: "#inbox",
          icon: Inbox,
          isSelected: true,
          endContent: Text(h, {
            type: "supporting",
            color: "secondary",
          }).children("24"),
        }),
        SideNavItem(h, { label: "Starred", href: "#starred", icon: Star }),
        SideNavItem(h, { label: "Sent", href: "#sent", icon: Send }),
        SideNavItem(h, { label: "Archive", href: "#archive", icon: Archive }),
      ],
    }),
});
