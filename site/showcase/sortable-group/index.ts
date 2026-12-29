import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "SortableGroup",
  description:
    "Several SortableLists between which the user moves rows, such as a board's columns. You lay the lists out.",
  examples: [
    {
      id: "board",
      title: "A board",
      description:
        "Drag a task to another column, the empty one too. With the keyboard, press a handle, then Left and Right change the column.",
      file: "SortableGroupBoard",
    },
    {
      id: "columns",
      title: "Shown and hidden",
      description:
        "Two lists in one card, one above the other, with compact rows. handleRevealBehavior adaptive shows a handle while its row is hovered or holds the focus.",
      file: "SortableGroupColumns",
    },
  ],
};
