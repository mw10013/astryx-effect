import type { Showcase } from "#site/showcase.ts";

import { SelectableCardPlans } from "./examples/SelectableCardPlans.ts";
import selectableCardPlansCode from "./examples/SelectableCardPlans.ts?raw";
import { SelectableCardVariants } from "./examples/SelectableCardVariants.ts";
import selectableCardVariantsCode from "./examples/SelectableCardVariants.ts?raw";

export const showcase: Showcase = {
  slug: "selectable-card",
  name: "SelectableCard",
  description:
    "A card that is one checkbox, with a box at its start and an accent ring while selected.",
  examples: [
    {
      id: "multi-select",
      title: "Multi-select",
      description:
        "A click anywhere on a card, or Space on its focused checkbox, toggles it; the model holds the set.",
      code: selectableCardPlansCode,
      render: (h) => SelectableCardPlans(h, {}),
    },
    {
      id: "variants",
      title: "Variants",
      description: "Each variant's selected ring, and a disabled card.",
      code: selectableCardVariantsCode,
      render: (h) => SelectableCardVariants(h, {}),
    },
  ],
};
