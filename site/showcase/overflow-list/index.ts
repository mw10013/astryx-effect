import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "OverflowList",
  description:
    "A row that hides the items that don't fit and draws an indicator for them.",
  examples: [
    {
      id: "menu",
      title: "Actions into a menu",
      description:
        "Drag the card's corner to resize it. overflowRenderer gets the hidden items' values, which the menu lists. The first action always shows.",
      file: "OverflowListMenu",
    },
    {
      id: "rows",
      title: "Over two rows",
      description:
        "maxRows wraps the items before it hides the rest. Drag the card's corner to resize it.",
      file: "OverflowListRows",
    },
    {
      id: "start",
      title: "From the start",
      description:
        "collapseFrom start hides the first items, and maxVisibleItems caps the row even with room to spare.",
      file: "OverflowListStart",
    },
  ],
};
