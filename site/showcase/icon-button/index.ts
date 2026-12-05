import type { Showcase } from "#site/showcase.ts";

import { IconButtonPress } from "./examples/IconButtonPress.ts";
import iconButtonPressCode from "./examples/IconButtonPress.ts?raw";
import { IconButtonSizes } from "./examples/IconButtonSizes.ts";
import iconButtonSizesCode from "./examples/IconButtonSizes.ts?raw";
import { IconButtonStates } from "./examples/IconButtonStates.ts";
import iconButtonStatesCode from "./examples/IconButtonStates.ts?raw";
import { IconButtonVariants } from "./examples/IconButtonVariants.ts";
import iconButtonVariantsCode from "./examples/IconButtonVariants.ts?raw";

export const showcase: Showcase = {
  slug: "icon-button",
  name: "IconButton",
  description:
    "A square button that draws only its icon, named for screen readers by its label.",
  examples: [
    {
      id: "press",
      title: "Press",
      description: "A like button whose press flips the model and its label.",
      code: iconButtonPressCode,
      render: (h) => IconButtonPress(h, {}),
    },
    {
      id: "variants",
      title: "Variants",
      description: "Primary, secondary, ghost and destructive.",
      code: iconButtonVariantsCode,
      render: (h) => IconButtonVariants(h, {}),
    },
    {
      id: "sizes",
      title: "Sizes",
      description: "Small, medium and large.",
      code: iconButtonSizesCode,
      render: (h) => IconButtonSizes(h, {}),
    },
    {
      id: "states",
      title: "Disabled and loading",
      description:
        "A disabled button leaves the tab order; a loading one draws a spinner in place of its icon.",
      code: iconButtonStatesCode,
      render: (h) => IconButtonStates(h, {}),
    },
  ],
};
