import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "ChatLayoutScrollButton",
  description:
    "The pill that goes back to the end of a conversation. ChatLayout draws one; use it alone with ChatStreamScroll.",
  examples: [
    {
      id: "states",
      title: "States",
      description:
        "Hidden, it leaves the tab order. A label widens it, so a new message shows.",
      file: "ChatLayoutScrollButtonStates",
    },
  ],
};
