import type { Showcase } from "#site/showcase.ts";

import { GridColumns } from "./examples/GridColumns.ts";
import gridColumnsCode from "./examples/GridColumns.ts?raw";
import { GridResponsive } from "./examples/GridResponsive.ts";
import gridResponsiveCode from "./examples/GridResponsive.ts?raw";
import { GridSpans } from "./examples/GridSpans.ts";
import gridSpansCode from "./examples/GridSpans.ts?raw";

export const showcase: Showcase = {
  slug: "grid",
  name: "Grid",
  description:
    "Lays items out in equal columns, a fixed count or as many as fit.",
  examples: [
    {
      id: "columns",
      title: "Columns",
      description: "A number of columns, each an equal share of the row.",
      code: gridColumnsCode,
      render: (h) => GridColumns(h, {}),
    },
    {
      id: "responsive",
      title: "Responsive columns",
      description:
        "columns with a minWidth fits as many tracks as the row holds, at most max; narrow the window to see them wrap.",
      code: gridResponsiveCode,
      render: (h) => GridResponsive(h, {}),
    },
    {
      id: "spans",
      title: "Spans",
      description:
        "GridSpan stretches an item over several columns, the full row, or several rows.",
      code: gridSpansCode,
      render: (h) => GridSpans(h, {}),
    },
  ],
};
