import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "EmptyState",
  description:
    "A placeholder for a content area with no data: a title, a reason and a next step.",
  examples: [
    {
      id: "inbox",
      title: "Icon, title and action",
      description:
        "icon draws above the title; actions draws below it. Compose fills the inbox; Clear inbox empties it again.",
      file: "EmptyStateInbox",
    },
    {
      id: "search",
      title: "No search results",
      description:
        "Clear the search, then enter kiwi. A screen reader announces the heading and description while focus stays in the field. Change kiwi to plum to hear the updated description.",
      file: "EmptyStateSearch",
    },
    {
      id: "compact",
      title: "Compact",
      description:
        "isCompact tightens the spacing and stacks the actions, for a card or a sidebar.",
      file: "EmptyStateCompact",
    },
  ],
};
