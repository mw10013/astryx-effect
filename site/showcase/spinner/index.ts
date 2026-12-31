import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "Spinner",
  description: "An animated loading indicator, announced as a progress bar.",
  examples: [
    {
      id: "label",
      title: "Label",
      description:
        "Press Load photos to show the spinner and announce its label. Cancel to hide it.",
      file: "SpinnerLabel",
    },
    {
      id: "sizes",
      title: "Sizes",
      description: "Small, medium, large and extra large.",
      file: "SpinnerSizes",
    },
    {
      id: "shades",
      title: "Shades",
      description:
        "The accent default, subtle, and inherit, which takes the color of the text around it.",
      file: "SpinnerShades",
    },
  ],
};
