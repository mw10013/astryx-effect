import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "TopNavItem",
  description: "A link in a top bar, with the current page filled in neutral.",
  examples: [
    {
      id: "bar",
      title: "Top bar",
      description:
        "A nav of links; a click selects one in the model and marks it aria-current.",
      file: "TopNavItemBar",
    },
    {
      id: "icons",
      title: "Icons",
      description:
        "An icon before the label, or only the icon, named by its label.",
      file: "TopNavItemIcons",
    },
    {
      id: "disabled",
      title: "Disabled",
      description:
        "A disabled item drops its href and keeps its tab stop, as Astryx's does.",
      file: "TopNavItemDisabled",
    },
  ],
};
