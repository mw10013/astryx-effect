import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "ScrollableArea",
  description:
    "A scroll viewport that joins the tab order while its content overflows.",
  examples: [
    {
      id: "log",
      title: "Vertical",
      description:
        "A fixed height over a long list, with the kit's scrollbar in Astryx's neutral color.",
      file: "ScrollableAreaLog",
    },
    {
      id: "wide",
      title: "Horizontal",
      description: "A single long line that scrolls on the inline axis.",
      file: "ScrollableAreaWide",
    },
  ],
};
