import { SideNav } from "astryx-effect/SideNav.ts";
import { SideNavItem } from "astryx-effect/SideNavItem.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

export const SideNavStates = Html.component({
  name: "SideNavStates",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    SideNav(h, {
      children: [
        SideNavItem(h, { label: "Small", href: "#small", size: "sm" }),
        SideNavItem(h, { label: "Medium", href: "#medium" }),
        SideNavItem(h, { label: "Large", href: "#large", size: "lg" }),
        SideNavItem(h, {
          label: "Audit log",
          href: "#audit",
          isDisabled: true,
        }),
      ],
    }),
});
