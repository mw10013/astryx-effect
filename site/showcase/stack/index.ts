import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "Stack",
  description:
    "Arranges items in a row or a column with a gap from the spacing scale.",
  examples: [
    {
      id: "direction",
      title: "Direction",
      description:
        "The same three items, stacked in the direction the model holds.",
      file: "StackDirection",
    },
    {
      id: "alignment",
      title: "Alignment",
      description:
        "justify spreads items along the main axis and align centers them on the cross axis.",
      file: "StackAlignment",
    },
    {
      id: "scrollable",
      title: "Scrollable",
      description: "A fixed height with isScrollable scrolls the overflow.",
      file: "StackScrollable",
    },
  ],
};
