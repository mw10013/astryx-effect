import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "CollapsibleGroup",
  description:
    "An accordion: a set of Collapsibles that open one at a time, or several, with the open ones held in your model.",
  examples: [
    {
      id: "faq",
      title: "One at a time",
      description:
        "Dividers between the questions. Opening one closes the last.",
      file: "CollapsibleGroupFaq",
    },
    {
      id: "multiple",
      title: "Several at once",
      description:
        "The kit's multiple prop, with compact rows, chevrons at the start and a disabled row.",
      file: "CollapsibleGroupMultiple",
    },
    {
      id: "cards",
      title: "In cards",
      description:
        "Without dividers the group adds no box of its own, so each item can sit in a Card.",
      file: "CollapsibleGroupCards",
    },
  ],
};
