import type { Showcase } from "#site/showcase.ts";

import { CenterAxes } from "./examples/CenterAxes.ts";
import centerAxesCode from "./examples/CenterAxes.ts?raw";
import { CenterInline } from "./examples/CenterInline.ts";
import centerInlineCode from "./examples/CenterInline.ts?raw";
import { CenterPage } from "./examples/CenterPage.ts";
import centerPageCode from "./examples/CenterPage.ts?raw";

export const showcase: Showcase = {
  slug: "center",
  name: "Center",
  description: "Centers its children horizontally, vertically or both.",
  examples: [
    {
      id: "axes",
      title: "Axes",
      description: "axis picks the direction to center in; both by default.",
      code: centerAxesCode,
      render: (h) => CenterAxes(h, {}),
    },
    {
      id: "page",
      title: "A centered card",
      description:
        "padding and minHeight give the card room, as a login page does.",
      code: centerPageCode,
      render: (h) => CenterPage(h, {}),
    },
    {
      id: "inline",
      title: "Inline",
      description: "isInline centers an icon inside a line of text.",
      code: centerInlineCode,
      render: (h) => CenterInline(h, {}),
    },
  ],
};
