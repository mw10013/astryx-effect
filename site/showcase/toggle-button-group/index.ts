import type { Showcase } from "#site/showcase.ts";

import { ToggleButtonGroupMode } from "./examples/ToggleButtonGroupMode.ts";
import toggleButtonGroupModeCode from "./examples/ToggleButtonGroupMode.ts?raw";
import { ToggleButtonGroupMultiple } from "./examples/ToggleButtonGroupMultiple.ts";
import toggleButtonGroupMultipleCode from "./examples/ToggleButtonGroupMultiple.ts?raw";
import { ToggleButtonGroupSizes } from "./examples/ToggleButtonGroupSizes.ts";
import toggleButtonGroupSizesCode from "./examples/ToggleButtonGroupSizes.ts?raw";
import { ToggleButtonGroupVertical } from "./examples/ToggleButtonGroupVertical.ts";
import toggleButtonGroupVerticalCode from "./examples/ToggleButtonGroupVertical.ts?raw";

export const showcase: Showcase = {
  slug: "toggle-button-group",
  name: "ToggleButtonGroup",
  description:
    "A row of ghost buttons that stay pressed, one at a time or several together.",
  examples: [
    {
      id: "mode",
      title: "Single",
      description:
        "Pressing a button presses it alone; pressing it again releases it, leaving none.",
      code: toggleButtonGroupModeCode,
      render: (h) => ToggleButtonGroupMode(h, {}),
    },
    {
      id: "multiple",
      title: "Multiple",
      description: "With multiple, each icon-only button toggles on its own.",
      code: toggleButtonGroupMultipleCode,
      render: (h) => ToggleButtonGroupMultiple(h, {}),
    },
    {
      id: "sizes",
      title: "Sizes",
      description: "Small, medium and large.",
      code: toggleButtonGroupSizesCode,
      render: (h) => ToggleButtonGroupSizes(h, {}),
    },
    {
      id: "vertical",
      title: "Vertical",
      description:
        "A vertical group moves with the up and down arrows; its disabled button is skipped.",
      code: toggleButtonGroupVerticalCode,
      render: (h) => ToggleButtonGroupVertical(h, {}),
    },
  ],
};
