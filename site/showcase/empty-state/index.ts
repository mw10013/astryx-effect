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
        "A search with no matches shows an EmptyState whose action clears the query. headingLevel sets the title's element, not its size.",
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
