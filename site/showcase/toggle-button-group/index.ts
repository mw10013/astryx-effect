import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "ToggleButtonGroup",
  description:
    "A row of ghost buttons that stay pressed, one at a time or several together.",
  examples: [
    {
      id: "mode",
      title: "Single",
      description:
        "Pressing a button presses it alone; pressing it again releases it, leaving none.",
      file: "ToggleButtonGroupMode",
    },
    {
      id: "multiple",
      title: "Multiple",
      description: "With multiple, each icon-only button toggles on its own.",
      file: "ToggleButtonGroupMultiple",
    },
    {
      id: "sizes",
      title: "Sizes",
      description: "Small, medium and large.",
      file: "ToggleButtonGroupSizes",
    },
    {
      id: "vertical",
      title: "Vertical",
      description:
        "A vertical group moves with the up and down arrows; its disabled button is skipped.",
      file: "ToggleButtonGroupVertical",
    },
  ],
};
