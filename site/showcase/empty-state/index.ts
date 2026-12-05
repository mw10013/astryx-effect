import type { Showcase } from "#site/showcase.ts";

import { EmptyStateCompact } from "./examples/EmptyStateCompact.ts";
import emptyStateCompactCode from "./examples/EmptyStateCompact.ts?raw";
import { EmptyStateInbox } from "./examples/EmptyStateInbox.ts";
import emptyStateInboxCode from "./examples/EmptyStateInbox.ts?raw";
import { EmptyStateSearch } from "./examples/EmptyStateSearch.ts";
import emptyStateSearchCode from "./examples/EmptyStateSearch.ts?raw";

export const showcase: Showcase = {
  slug: "empty-state",
  name: "EmptyState",
  description:
    "A placeholder for a content area with no data: a title, a reason and a next step.",
  examples: [
    {
      id: "inbox",
      title: "Icon, title and action",
      description:
        "icon draws above the title; actions draws below it. Compose fills the inbox; Clear inbox empties it again.",
      code: emptyStateInboxCode,
      render: (h) => EmptyStateInbox(h, {}),
    },
    {
      id: "search",
      title: "No search results",
      description:
        "A search with no matches shows an EmptyState whose action clears the query. headingLevel sets the title's element, not its size.",
      code: emptyStateSearchCode,
      render: (h) => EmptyStateSearch(h, {}),
    },
    {
      id: "compact",
      title: "Compact",
      description:
        "isCompact tightens the spacing and stacks the actions, for a card or a sidebar.",
      code: emptyStateCompactCode,
      render: (h) => EmptyStateCompact(h, {}),
    },
  ],
};
