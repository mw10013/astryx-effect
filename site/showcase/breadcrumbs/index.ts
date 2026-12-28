import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "Breadcrumbs",
  description:
    "A trail of links from the root to the current page, in a navigation landmark.",
  examples: [
    {
      id: "trail",
      title: "Trail",
      description:
        "Links up to the current page, which is the last item; the supporting variant is smaller, with its own separator.",
      file: "BreadcrumbsTrail",
    },
    {
      id: "folders",
      title: "Buttons and a menu",
      description:
        "Items that press a message, and the folders above folded into a menu, under a title, that the model opens.",
      file: "BreadcrumbsFolders",
    },
  ],
};
