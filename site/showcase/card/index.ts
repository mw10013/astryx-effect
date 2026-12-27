import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "Card",
  description:
    "A container for a self-contained item, with the theme's background, border, radius and padding.",
  examples: [
    {
      id: "content",
      title: "Content",
      description:
        "A title, a supporting line and actions in the theme's card padding.",
      file: "CardContent",
    },
    {
      id: "variants",
      title: "Variants",
      description: "Only default draws a border; the rest are fills.",
      file: "CardVariants",
    },
    {
      id: "elevation",
      title: "Elevation",
      description: "The card's resting shadow.",
      file: "CardElevations",
    },
  ],
};
