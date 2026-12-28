import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "MetadataList",
  description:
    "Labels and their values, beside or above each other, in one column, several, or a row.",
  examples: [
    {
      id: "layouts",
      title: "Layouts",
      description:
        "label sets where labels sit and how wide they are; columns and orientation set the grid. Pick a layout to redraw the same details.",
      file: "MetadataListLayouts",
    },
    {
      id: "profile",
      title: "Icons, title and rich values",
      description:
        "maxNumOfItems limits the initial rows and adds a button to reveal the rest. Horizontal lists show every item.",
      file: "MetadataListProfile",
    },
  ],
};
