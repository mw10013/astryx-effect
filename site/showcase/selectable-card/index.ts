import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "SelectableCard",
  description:
    "A card that is one checkbox, with a box at its start and an accent ring while selected.",
  examples: [
    {
      id: "multi-select",
      title: "Multi-select",
      description:
        "A click anywhere on a card, or Space on its focused checkbox, toggles it; the model holds the set.",
      file: "SelectableCardPlans",
    },
    {
      id: "variants",
      title: "Variants",
      description: "Each variant's selected ring, and a disabled card.",
      file: "SelectableCardVariants",
    },
  ],
};
