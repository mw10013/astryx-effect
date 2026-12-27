import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "Badge",
  description:
    "A one-line pill for a status or a category, with an optional leading icon.",
  examples: [
    {
      id: "variants",
      title: "Variants",
      description:
        "Solid semantic variants for a status, and tinted colors for a category.",
      file: "BadgeVariants",
    },
    {
      id: "icon",
      title: "Icon",
      description: "An icon before the label.",
      file: "BadgeIcon",
    },
    {
      id: "status",
      title: "Live status",
      description:
        "A count in a button that reading clears, and an order's status that changes when it is fulfilled.",
      file: "BadgeStatus",
    },
  ],
};
