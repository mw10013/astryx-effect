import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "Pagination",
  description:
    "Previous and next buttons, with page numbers, a count or a page of total between them; each press sends the page it goes to.",
  examples: [
    {
      id: "pages",
      title: "Pages",
      description:
        "Page numbers around the current page, the rest folded into an ellipsis; the model holds the page.",
      file: "PaginationPages",
    },
    {
      id: "cursor",
      title: "Cursor",
      description:
        "No total, only whether more pages follow: previous and next alone, as a feed or a directory pages by cursor.",
      file: "PaginationCursor",
    },
  ],
};
