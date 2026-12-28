import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "Layout",
  description:
    "A header, side panels around the content, and a footer, each region padded and optionally divided from the content.",
  examples: [
    {
      id: "regions",
      title: "Header, content and footer",
      description:
        "The layout grows with its children. If you supply both content and children, content takes precedence.",
      file: "LayoutRegions",
    },
    {
      id: "fill",
      title: "Fill a fixed height",
      description:
        "Fills its container's height, keeps the header and footer in place, and scrolls the content between them.",
      file: "LayoutFill",
    },
    {
      id: "panels",
      title: "Start and end panels",
      description:
        "A navigation panel at the start and a details panel at the end, which the header's button hides and shows.",
      file: "LayoutPanels",
    },
    {
      id: "content-width",
      title: "Content width",
      description:
        "Aligns the header, the panel and the content to one centered column, with the scroll bar at the edge.",
      file: "LayoutContentWidth",
    },
  ],
};
