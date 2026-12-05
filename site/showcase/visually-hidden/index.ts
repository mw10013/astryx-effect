import type { Showcase } from "#site/showcase.ts";

import { VisuallyHiddenLink } from "./examples/VisuallyHiddenLink.ts";
import visuallyHiddenLinkCode from "./examples/VisuallyHiddenLink.ts?raw";
import { VisuallyHiddenLiveRegion } from "./examples/VisuallyHiddenLiveRegion.ts";
import visuallyHiddenLiveRegionCode from "./examples/VisuallyHiddenLiveRegion.ts?raw";

export const showcase: Showcase = {
  slug: "visually-hidden",
  name: "VisuallyHidden",
  description: "Content a screen reader reads that takes no space on screen.",
  examples: [
    {
      id: "link",
      title: "Link context",
      description:
        "The link reads “Read more about pricing” to a screen reader; the hidden words take no space.",
      code: visuallyHiddenLinkCode,
      render: (h) => VisuallyHiddenLink(h, {}),
    },
    {
      id: "live-region",
      title: "Live region",
      description:
        "A hidden `aria-live` region announces each save without drawing anything.",
      code: visuallyHiddenLiveRegionCode,
      render: (h) => VisuallyHiddenLiveRegion(h, {}),
    },
  ],
};
