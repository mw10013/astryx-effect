import { HStack } from "astryx-effect/HStack.ts";
import { TopNavItem } from "astryx-effect/TopNavItem.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const Section = Schema.Literals(["overview", "projects", "team", "billing"]);

const SECTIONS = [
  { value: "overview", label: "Overview" },
  { value: "projects", label: "Projects" },
  { value: "team", label: "Team" },
  { value: "billing", label: "Billing" },
] as const;

const TopNavItemBarMessage = UiSchema.TaggedEnum({
  PressedSection: { section: Section },
});

export const TopNavItemBar = Html.component({
  name: "TopNavItemBar",
  model: Schema.Struct({ section: Section }),
  message: TopNavItemBarMessage,
}).make({
  init: () => ({ section: "overview" as const }),
  update: ($, { section }) => $.evolve({ section: () => section }),
  view: (h, model) =>
    HStack(h, { as: "nav", gap: 1, vAlign: "center" })
      .attr("aria-label", "Workspace")
      .children(
        SECTIONS.map(({ value, label }) => {
          const isSelected = value === model.section;
          return TopNavItem(h, { label, href: `#${value}`, isSelected })
            .attr("aria-current", isSelected ? "page" : undefined)
            .on(
              "click",
              TopNavItemBarMessage.PressedSection({ section: value }),
              {
                preventDefault: true,
              },
            );
        }),
      ),
});
