import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";
import { Mail } from "lucide-static";

import { svg } from "#astryx-effect/glyph.ts";
import { SideNav } from "#astryx-effect/SideNav.ts";
import { SideNavItem } from "#astryx-effect/SideNavItem.ts";

const Message = UiSchema.TaggedEnum({
  Collapsed: { collapsed: Schema.Boolean },
});

export const NoButton = Html.component({
  name: "SideNavNoButton",
  model: Schema.Struct({ collapsed: Schema.Boolean }),
  message: Message,
  restore: false,
}).make({
  init: () => ({ collapsed: false }),
  update: {
    Collapsed: ($, { collapsed }) => $.evolve({ collapsed }),
  },
  view: (h, { collapsed }) =>
    SideNav(h, {
      collapsible: {
        isCollapsed: collapsed,
        hasButton: false,
        onCollapsedChange: (collapsed) => Message.Collapsed({ collapsed }),
      },
      resizable: {
        width: 260,
        onWidthChange: () => Message.Collapsed({ collapsed }),
      },
      children: [
        SideNavItem(h, { label: "Hidden on the rail", href: "#plain" }),
        SideNavItem(h, {
          label: "Inbox",
          icon: svg(Mail),
          href: "#inbox",
          isNavCollapsed: collapsed,
        }),
      ],
    }),
});
