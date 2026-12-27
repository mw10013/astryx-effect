import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "Center",
  description: "Centers its children horizontally, vertically or both.",
  examples: [
    {
      id: "axes",
      title: "Axes",
      description: "axis picks the direction to center in; both by default.",
      file: "CenterAxes",
    },
    {
      id: "page",
      title: "A centered card",
      description:
        "padding and minHeight give the card room, as a login page does.",
      file: "CenterPage",
    },
    {
      id: "inline",
      title: "Inline",
      description: "isInline centers an icon inside a line of text.",
      file: "CenterInline",
    },
  ],
};
