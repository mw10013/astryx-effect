import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "TopNavMenu",
  description:
    "A top nav item that opens a menu of rich rows on hover or a press.",
  examples: [
    {
      id: "products",
      title: "Products menu",
      description:
        "Two link rows and an action row, which reports the pick to the model.",
      file: "TopNavMenuProducts",
    },
  ],
};
