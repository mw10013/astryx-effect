import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "List",
  description:
    "Rows of a label, a description and start and end content, static, pressable or linked.",
  examples: [
    {
      id: "nav",
      title: "Pressable rows",
      description:
        "onPress makes a row a button; isSelected fills it and marks it current. Press a row to select it.",
      file: "ListNav",
    },
    {
      id: "links",
      title: "Links and dividers",
      description:
        "href makes a row a link. hasDividers draws a line between rows; edge bleed reaches the card's edges.",
      file: "ListLinks",
    },
    {
      id: "markers",
      title: "Markers and headers",
      description:
        "listStyle draws bullets or numbers, start sets the first number, and header names the list.",
      file: "ListMarkers",
    },
    {
      id: "swipe",
      title: "Swipe actions",
      description:
        "Slide a row sideways with a finger, or Tab to an action. A full swipe performs the outermost one. Use the menu to archive a message and watch the keyed rows below it glide up.",
      file: "ListSwipe",
    },
  ],
};
