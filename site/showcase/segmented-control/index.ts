import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "SegmentedControl",
  description:
    "A row of segments that picks exactly one of a few options, as a radio group.",
  examples: [
    {
      id: "view",
      title: "Pick",
      description:
        "A click or the arrow keys pick a segment, and the model holds the value.",
      file: "SegmentedControlView",
    },
    {
      id: "icons",
      title: "Icons",
      description:
        "Segments with an icon before the label, and icon-only segments named by their label.",
      file: "SegmentedControlIcons",
    },
    {
      id: "sizes",
      title: "Sizes and fill",
      description:
        "Small, medium and large, and a fill layout that stretches the segments across the row.",
      file: "SegmentedControlSizes",
    },
    {
      id: "disabled",
      title: "Disabled",
      description:
        "A disabled segment the arrow keys skip, and a whole disabled control with its reason as a title.",
      file: "SegmentedControlDisabled",
    },
  ],
};
