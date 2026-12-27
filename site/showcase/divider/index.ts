import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "Divider",
  description:
    "A line between sections of content, announced as a separator, with an optional label at its center.",
  examples: [
    {
      id: "label",
      title: "Label",
      description: "A label sits at the center of the line and names it.",
      file: "DividerLabel",
    },
    {
      id: "vertical",
      title: "Vertical",
      description: "A vertical divider fills the height of its row.",
      file: "DividerVertical",
    },
    {
      id: "variants",
      title: "Variants",
      description:
        "Subtle and strong weights, and a full-bleed line that reaches past the card's padding.",
      file: "DividerVariants",
    },
  ],
};
