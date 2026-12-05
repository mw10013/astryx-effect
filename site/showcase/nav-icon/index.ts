import type { Showcase } from "#site/showcase.ts";

import { NavIconHeading } from "./examples/NavIconHeading.ts";
import navIconHeadingCode from "./examples/NavIconHeading.ts?raw";
import { NavIconMarks } from "./examples/NavIconMarks.ts";
import navIconMarksCode from "./examples/NavIconMarks.ts?raw";

export const showcase: Showcase = {
  slug: "nav-icon",
  name: "NavIcon",
  description:
    "A circle in the accent color that holds an icon, as a nav heading's logo.",
  examples: [
    {
      id: "marks",
      title: "Icons",
      description:
        "icon takes any content; a small Icon fits the circle, which is as tall as a medium control.",
      code: navIconMarksCode,
      render: (h) => NavIconMarks(h, {}),
    },
    {
      id: "heading",
      title: "Beside a heading",
      description: "A NavIcon marks the app's name at the top of a side nav.",
      code: navIconHeadingCode,
      render: (h) => NavIconHeading(h, {}),
    },
  ],
};
