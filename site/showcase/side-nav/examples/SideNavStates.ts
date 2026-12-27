import { SideNav } from "astryx-effect/SideNav.ts";
import { SideNavItem } from "astryx-effect/SideNavItem.ts";
import type * as Html from "effect/ui/html/Html";

export const SideNavStates = <M>(h: Html.H<M>) =>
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
  });
