import type { Showcase } from "#site/showcase.ts";

import { HeadingDisplay } from "./examples/HeadingDisplay.ts";
import headingDisplayCode from "./examples/HeadingDisplay.ts?raw";
import { HeadingLevels } from "./examples/HeadingLevels.ts";
import headingLevelsCode from "./examples/HeadingLevels.ts?raw";
import { HeadingOutline } from "./examples/HeadingOutline.ts";
import headingOutlineCode from "./examples/HeadingOutline.ts?raw";

export const showcase: Showcase = {
  slug: "heading",
  name: "Heading",
  description:
    "A heading from h1 to h6, sized by its level or by a display type.",
  examples: [
    {
      id: "levels",
      title: "Levels",
      description: "level sets the element and the size.",
      code: headingLevelsCode,
      render: (h) => HeadingLevels(h, {}),
    },
    {
      id: "display",
      title: "Display types",
      description:
        "A display type gives a heading a larger size and keeps its element.",
      code: headingDisplayCode,
      render: (h) => HeadingDisplay(h, {}),
    },
    {
      id: "outline",
      title: "Outline, truncation and color",
      description:
        "accessibilityLevel announces another level than the one drawn; maxLines cuts a long heading.",
      code: headingOutlineCode,
      render: (h) => HeadingOutline(h, {}),
    },
  ],
};
