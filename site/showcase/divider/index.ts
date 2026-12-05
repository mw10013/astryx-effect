import type { Showcase } from "#site/showcase.ts";

import { DividerLabel } from "./examples/DividerLabel.ts";
import dividerLabelCode from "./examples/DividerLabel.ts?raw";
import { DividerVariants } from "./examples/DividerVariants.ts";
import dividerVariantsCode from "./examples/DividerVariants.ts?raw";
import { DividerVertical } from "./examples/DividerVertical.ts";
import dividerVerticalCode from "./examples/DividerVertical.ts?raw";

export const showcase: Showcase = {
  slug: "divider",
  name: "Divider",
  description:
    "A line between sections of content, announced as a separator, with an optional label at its center.",
  examples: [
    {
      id: "label",
      title: "Label",
      description: "A label sits at the center of the line and names it.",
      code: dividerLabelCode,
      render: (h) => DividerLabel(h, {}),
    },
    {
      id: "vertical",
      title: "Vertical",
      description: "A vertical divider fills the height of its row.",
      code: dividerVerticalCode,
      render: (h) => DividerVertical(h, {}),
    },
    {
      id: "variants",
      title: "Variants",
      description:
        "Subtle and strong weights, and a full-bleed line that reaches past the card's padding.",
      code: dividerVariantsCode,
      render: (h) => DividerVariants(h, {}),
    },
  ],
};
