import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "Pagination",
  description:
    "Previous and next buttons, with page numbers, dots, a page box, a count or a page of total between them; each press sends the page it goes to.",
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
    {
      id: "dots",
      title: "Dots",
      description:
        "A dot per page, for a carousel; the arrow keys move between them.",
      file: "PaginationDots",
    },
    {
      id: "input",
      title: "Input",
      description:
        "A box to type a page into, for long runs; Enter or leaving the box goes there.",
      file: "PaginationInput",
    },
    {
      id: "page-sizes",
      title: "Page sizes",
      description:
        "A select of page sizes before the controls; a choice also goes to page 1.",
      file: "PaginationPageSizes",
    },
    {
      id: "links",
      title: "Links",
      description:
        "Numbers and arrows that are links, so a page opens in a new tab and has a URL.",
      file: "PaginationLinks",
    },
  ],
};
