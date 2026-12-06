import type { Showcase } from "#site/showcase.ts";

import { PaginationCursor } from "./examples/PaginationCursor.ts";
import paginationCursorCode from "./examples/PaginationCursor.ts?raw";
import { PaginationPages } from "./examples/PaginationPages.ts";
import paginationPagesCode from "./examples/PaginationPages.ts?raw";

export const showcase: Showcase = {
  slug: "pagination",
  name: "Pagination",
  description:
    "Previous and next buttons, with page numbers, a count or a page of total between them; each press sends the page it goes to.",
  examples: [
    {
      id: "pages",
      title: "Pages",
      description:
        "Page numbers around the current page, the rest folded into an ellipsis; the model holds the page.",
      code: paginationPagesCode,
      render: (h) => PaginationPages(h, {}),
    },
    {
      id: "cursor",
      title: "Cursor",
      description:
        "No total, only whether more pages follow: previous and next alone, as a feed or a directory pages by cursor.",
      code: paginationCursorCode,
      render: (h) => PaginationCursor(h, {}),
    },
  ],
};
