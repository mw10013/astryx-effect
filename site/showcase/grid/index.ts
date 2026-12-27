import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "Grid",
  description:
    "Lays items out in equal columns, a fixed count or as many as fit.",
  examples: [
    {
      id: "columns",
      title: "Columns",
      description: "A number of columns, each an equal share of the row.",
      file: "GridColumns",
    },
    {
      id: "responsive",
      title: "Responsive columns",
      description:
        "columns with a minWidth fits as many tracks as the row holds, at most max; narrow the window to see them wrap.",
      file: "GridResponsive",
    },
    {
      id: "spans",
      title: "Spans",
      description:
        "GridSpan stretches an item over several columns, the full row, or several rows.",
      file: "GridSpans",
    },
  ],
};
