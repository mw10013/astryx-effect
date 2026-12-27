import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "ToggleButton",
  description:
    "A button that stays pressed until clicked again, its value in your model.",
  examples: [
    {
      id: "format",
      title: "Icon-only toggles",
      description:
        "Each toggle stores its own value; the line below lists the ones pressed.",
      file: "ToggleButtonFormat",
    },
    {
      id: "labels",
      title: "Sizes, pressed icons and elevation",
      description:
        "A pressed toggle swaps to its pressed icon and sets its label semibold.",
      file: "ToggleButtonLabels",
    },
    {
      id: "states",
      title: "Loading and disabled",
      description:
        "`isLoading` is only a look, so the app ignores the toggle while it saves.",
      file: "ToggleButtonStates",
    },
  ],
};
