import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "ResizeHandle",
  description:
    "A separator that resizes the panel beside it by a drag or the arrow keys, with the panel's size in the model.",
  examples: [
    {
      id: "details-panel",
      title: "Details panel",
      description:
        "A LayoutPanel at the end of a Layout, between 200 and 400 pixels wide. The panel and the handle take one region, and isReversed says that the panel comes after the handle. The pill shows on hover and focus.",
      file: "ResizeHandleDetailsPanel",
    },
    {
      id: "collapsible",
      title: "Collapsible panel",
      description:
        "Let the handle go near the edge, double-click it or press Enter on it to collapse the panel, and again to open it to the size it had. The header's button sets the same flag.",
      file: "ResizeHandleCollapsible",
    },
    {
      id: "vertical",
      title: "Vertical, with snap points",
      description:
        "regionSize gives the height for an element that isn't a LayoutPanel. The pane starts at half of its container and, once moved, rests at 80, 140 or 200 pixels.",
      file: "ResizeHandleVertical",
    },
  ],
};
