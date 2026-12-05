import type { Showcase } from "#site/showcase.ts";

import { MetadataListLayouts } from "./examples/MetadataListLayouts.ts";
import metadataListLayoutsCode from "./examples/MetadataListLayouts.ts?raw";
import { MetadataListProfile } from "./examples/MetadataListProfile.ts";
import metadataListProfileCode from "./examples/MetadataListProfile.ts?raw";

export const showcase: Showcase = {
  slug: "metadata-list",
  name: "MetadataList",
  description:
    "Labels and their values, beside or above each other, in one column, several, or a row.",
  examples: [
    {
      id: "layouts",
      title: "Layouts",
      description:
        "label sets where labels sit and how wide they are; columns and orientation set the grid. Pick a layout to redraw the same details.",
      code: metadataListLayoutsCode,
      render: (h) => MetadataListLayouts(h, {}),
    },
    {
      id: "profile",
      title: "Icons, title and rich values",
      description:
        "Each item takes an icon before its label, and any content as its value; title draws above the list.",
      code: metadataListProfileCode,
      render: (h) => MetadataListProfile(h, {}),
    },
  ],
};
