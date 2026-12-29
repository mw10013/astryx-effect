import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "SortableList",
  description:
    "A List whose rows the user puts in order, by dragging or with the keyboard. Your model holds the order.",
  examples: [
    {
      id: "tasks",
      title: "Put rows in order",
      description:
        "Drag a row, or press its handle, move the line with the arrow keys and press again to drop it. Escape cancels.",
      file: "SortableListTasks",
    },
    {
      id: "ranked",
      title: "Numbered, with handles first",
      description:
        "listStyle numbers the rows by their place, and handlePlacement puts the handles at the start. The last row is disabled, so its handle can't be pressed.",
      file: "SortableListRanked",
    },
    {
      id: "card",
      title: "Pressable rows in a card",
      description:
        "With onPress the row's body is a button, so only its handle drags it. edge bleed takes the dividers to the card's edges.",
      file: "SortableListCard",
    },
    {
      id: "adaptive",
      title: "Handles that show on hover",
      description:
        "handleRevealBehavior adaptive hides a handle until its row is hovered or holds the focus. On a touch screen, handles always show.",
      file: "SortableListAdaptive",
    },
  ],
};
