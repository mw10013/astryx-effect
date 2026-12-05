import { HStack } from "astryx-effect/HStack.ts";
import { TopNavItem } from "astryx-effect/TopNavItem.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

export const TopNavItemDisabled = Html.component({
  name: "TopNavItemDisabled",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    HStack(h, { as: "nav", gap: 1, vAlign: "center" })
      .attr("aria-label", "Admin")
      .children(
        TopNavItem(h, { label: "Members", href: "#members" }),
        TopNavItem(h, { label: "Audit log", href: "#audit", isDisabled: true }),
      ),
});
