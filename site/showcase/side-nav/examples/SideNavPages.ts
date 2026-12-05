import { SideNav } from "astryx-effect/SideNav.ts";
import { SideNavItem } from "astryx-effect/SideNavItem.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const Page = Schema.Literals(["overview", "projects", "team", "billing"]);

const PAGES = [
  { value: "overview", label: "Overview" },
  { value: "projects", label: "Projects" },
  { value: "team", label: "Team" },
  { value: "billing", label: "Billing" },
] as const;

const SideNavPagesMessage = UiSchema.TaggedEnum({
  PressedPage: { page: Page },
});

export const SideNavPages = Html.component({
  name: "SideNavPages",
  model: Schema.Struct({ page: Page }),
  message: SideNavPagesMessage,
}).make({
  init: () => ({ page: "overview" as const }),
  update: ($, { page }) => $.evolve({ page: () => page }),
  view: (h, model) =>
    SideNav(h, {
      children: PAGES.map(({ value, label }) =>
        SideNavItem(h, {
          label,
          href: `#${value}`,
          isSelected: value === model.page,
        }).on("click", SideNavPagesMessage.PressedPage({ page: value }), {
          preventDefault: true,
        }),
      ),
    }),
});
