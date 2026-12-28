import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "StatusDot",
  description:
    "A small dot in a status color, named for assistive tech, that can pulse.",
  examples: [
    {
      id: "variants",
      title: "Variants",
      description:
        "Five status colors. Hover or focus a dot for its tooltip. label names the dot as an image; the visible text beside it is hidden from assistive tech so the status is read once. isPulsing fades the dot in and out for a status that is still changing, unless the user reduces motion.",
      file: "StatusDotVariants",
    },
    {
      id: "in-list",
      title: "In a list",
      description:
        "A StatusDot as a ListItem's endContent, as a chat list draws presence.",
      file: "StatusDotInList",
    },
  ],
};
