import { HStack } from "astryx-effect/HStack.ts";
import { TopNavItem } from "astryx-effect/TopNavItem.ts";
import type * as Html from "effect/ui/html/Html";

export const TopNavItemDisabled = <M>(h: Html.H<M>) =>
  HStack(h, { as: "nav", gap: 1, vAlign: "center" })
    .attr("aria-label", "Admin")
    .children(
      TopNavItem(h, { label: "Members", href: "#members" }),
      TopNavItem(h, { label: "Audit log", href: "#audit", isDisabled: true }),
    );
