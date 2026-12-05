import type { Showcase } from "#site/showcase.ts";

import { SegmentedControlDisabled } from "./examples/SegmentedControlDisabled.ts";
import segmentedControlDisabledCode from "./examples/SegmentedControlDisabled.ts?raw";
import { SegmentedControlIcons } from "./examples/SegmentedControlIcons.ts";
import segmentedControlIconsCode from "./examples/SegmentedControlIcons.ts?raw";
import { SegmentedControlSizes } from "./examples/SegmentedControlSizes.ts";
import segmentedControlSizesCode from "./examples/SegmentedControlSizes.ts?raw";
import { SegmentedControlView } from "./examples/SegmentedControlView.ts";
import segmentedControlViewCode from "./examples/SegmentedControlView.ts?raw";

export const showcase: Showcase = {
  slug: "segmented-control",
  name: "SegmentedControl",
  description:
    "A row of segments that picks exactly one of a few options, as a radio group.",
  examples: [
    {
      id: "view",
      title: "Pick",
      description:
        "A click or the arrow keys pick a segment, and the model holds the value.",
      code: segmentedControlViewCode,
      render: (h) => SegmentedControlView(h, {}),
    },
    {
      id: "icons",
      title: "Icons",
      description:
        "Segments with an icon before the label, and icon-only segments named by their label.",
      code: segmentedControlIconsCode,
      render: (h) => SegmentedControlIcons(h, {}),
    },
    {
      id: "sizes",
      title: "Sizes and fill",
      description:
        "Small, medium and large, and a fill layout that stretches the segments across the row.",
      code: segmentedControlSizesCode,
      render: (h) => SegmentedControlSizes(h, {}),
    },
    {
      id: "disabled",
      title: "Disabled",
      description:
        "A disabled segment the arrow keys skip, and a whole disabled control with its reason as a title.",
      code: segmentedControlDisabledCode,
      render: (h) => SegmentedControlDisabled(h, {}),
    },
  ],
};
