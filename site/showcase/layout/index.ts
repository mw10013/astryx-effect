import type { Showcase } from "#site/showcase.ts";

import { LayoutFill } from "./examples/LayoutFill.ts";
import layoutFillCode from "./examples/LayoutFill.ts?raw";
import { LayoutRegions } from "./examples/LayoutRegions.ts";
import layoutRegionsCode from "./examples/LayoutRegions.ts?raw";

export const showcase: Showcase = {
  slug: "layout",
  name: "Layout",
  description:
    "A header, a content and a footer stacked, each region padded and optionally divided from the content.",
  examples: [
    {
      id: "regions",
      title: "Header, content and footer",
      description:
        "Grows with its content, with dividers on the header and footer.",
      code: layoutRegionsCode,
      render: (h) => LayoutRegions(h, {}),
    },
    {
      id: "fill",
      title: "Fill a fixed height",
      description:
        "Fills its container's height, keeps the header and footer in place, and scrolls the content between them.",
      code: layoutFillCode,
      render: (h) => LayoutFill(h, {}),
    },
  ],
};
