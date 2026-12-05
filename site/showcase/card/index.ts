import type { Showcase } from "#site/showcase.ts";

import { CardContent } from "./examples/CardContent.ts";
import cardContentCode from "./examples/CardContent.ts?raw";
import { CardElevations } from "./examples/CardElevations.ts";
import cardElevationsCode from "./examples/CardElevations.ts?raw";
import { CardVariants } from "./examples/CardVariants.ts";
import cardVariantsCode from "./examples/CardVariants.ts?raw";

export const showcase: Showcase = {
  slug: "card",
  name: "Card",
  description:
    "A container for a self-contained item, with the theme's background, border, radius and padding.",
  examples: [
    {
      id: "content",
      title: "Content",
      description:
        "A title, a supporting line and actions in the theme's card padding.",
      code: cardContentCode,
      render: (h) => CardContent(h, {}),
    },
    {
      id: "variants",
      title: "Variants",
      description: "Only default draws a border; the rest are fills.",
      code: cardVariantsCode,
      render: (h) => CardVariants(h, {}),
    },
    {
      id: "elevation",
      title: "Elevation",
      description: "The card's resting shadow.",
      code: cardElevationsCode,
      render: (h) => CardElevations(h, {}),
    },
  ],
};
