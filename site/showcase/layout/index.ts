import type { Showcase } from "#site/showcase.ts";

import { LayoutContentWidth } from "./examples/LayoutContentWidth.ts";
import layoutContentWidthCode from "./examples/LayoutContentWidth.ts?raw";
import { LayoutFill } from "./examples/LayoutFill.ts";
import layoutFillCode from "./examples/LayoutFill.ts?raw";
import { LayoutPanels } from "./examples/LayoutPanels.ts";
import layoutPanelsCode from "./examples/LayoutPanels.ts?raw";
import { LayoutRegions } from "./examples/LayoutRegions.ts";
import layoutRegionsCode from "./examples/LayoutRegions.ts?raw";

export const showcase: Showcase = {
  slug: "layout",
  name: "Layout",
  description:
    "A header, side panels around the content, and a footer, each region padded and optionally divided from the content.",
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
    {
      id: "panels",
      title: "Start and end panels",
      description:
        "A navigation panel at the start and a details panel at the end, which the header's button hides and shows.",
      code: layoutPanelsCode,
      render: (h) => LayoutPanels(h, {}),
    },
    {
      id: "content-width",
      title: "Content width",
      description:
        "Aligns the header, the panel and the content to one centered column, with the scroll bar at the edge.",
      code: layoutContentWidthCode,
      render: (h) => LayoutContentWidth(h, {}),
    },
  ],
};
