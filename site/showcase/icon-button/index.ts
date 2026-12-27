import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "IconButton",
  description:
    "A square button that draws only its icon, named for screen readers by its label.",
  examples: [
    {
      id: "press",
      title: "Press",
      description: "A like button whose press flips the model and its label.",
      file: "IconButtonPress",
    },
    {
      id: "variants",
      title: "Variants",
      description: "Primary, secondary, ghost and destructive.",
      file: "IconButtonVariants",
    },
    {
      id: "sizes",
      title: "Sizes",
      description: "Small, medium and large.",
      file: "IconButtonSizes",
    },
    {
      id: "states",
      title: "Disabled and loading",
      description:
        "A disabled button leaves the tab order; a loading one draws a spinner in place of its icon.",
      file: "IconButtonStates",
    },
  ],
};
