import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "ChatStreamScroll",
  description:
    "The scrolling of ChatLayout without its look: follows the end, keeps the reader's place, and says which of the two it does.",
  examples: [
    {
      id: "log",
      title: "In a layout of your own",
      description:
        "A deploy's log in a card. The header reads isFollowing, and the footer's button is the toEnd part.",
      file: "ChatStreamScrollLog",
    },
  ],
};
