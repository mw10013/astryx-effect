import type { Showcase } from "#site/showcase.ts";

import { ButtonPress } from "./examples/ButtonPress.ts";
import buttonPressCode from "./examples/ButtonPress.ts?raw";
import { ButtonSizes } from "./examples/ButtonSizes.ts";
import buttonSizesCode from "./examples/ButtonSizes.ts?raw";
import { ButtonStates } from "./examples/ButtonStates.ts";
import buttonStatesCode from "./examples/ButtonStates.ts?raw";
import { ButtonVariants } from "./examples/ButtonVariants.ts";
import buttonVariantsCode from "./examples/ButtonVariants.ts?raw";

export const showcase: Showcase = {
  slug: "button",
  name: "Button",
  description:
    "A button with Astryx's look that sends a message when it is pressed.",
  examples: [
    {
      id: "press",
      title: "Press",
      description: "A primary button whose press updates the model.",
      code: buttonPressCode,
      render: (h) => ButtonPress(h, {}),
    },
    {
      id: "variants",
      title: "Variants",
      description: "Primary, secondary, ghost and destructive.",
      code: buttonVariantsCode,
      render: (h) => ButtonVariants(h, {}),
    },
    {
      id: "sizes",
      title: "Sizes",
      description: "Small, medium and large, and a square icon-only button.",
      code: buttonSizesCode,
      render: (h) => ButtonSizes(h, {}),
    },
    {
      id: "states",
      title: "Disabled and loading",
      description:
        "A disabled button leaves the tab order unless focusableWhenDisabled keeps it; a loading one shows a spinner and stays focusable.",
      code: buttonStatesCode,
      render: (h) => ButtonStates(h, {}),
    },
  ],
};
