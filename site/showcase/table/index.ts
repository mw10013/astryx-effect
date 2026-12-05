import type { Showcase } from "#site/showcase.ts";

import { TableAppearance } from "./examples/TableAppearance.ts";
import tableAppearanceCode from "./examples/TableAppearance.ts?raw";
import { TableFilter } from "./examples/TableFilter.ts";
import tableFilterCode from "./examples/TableFilter.ts?raw";
import { TableTopPages } from "./examples/TableTopPages.ts";
import tableTopPagesCode from "./examples/TableTopPages.ts?raw";

export const showcase: Showcase = {
  slug: "table",
  name: "Table",
  description:
    "Rows of data in columns with proportional and fixed widths, custom cells, dividers, stripes and hover.",
  examples: [
    {
      id: "top-pages",
      title: "Custom cells in a card",
      description:
        "renderCell draws a bar over a count; pixel and proportional set the widths. In a card the table reaches its edges. Hover a row.",
      code: tableTopPagesCode,
      render: (h) => TableTopPages(h, {}),
    },
    {
      id: "appearance",
      title: "Density, dividers and stripes",
      description:
        "density sets the padding, dividers draws rows, columns, both or none, and isStriped washes every second row.",
      code: tableAppearanceCode,
      render: (h) => TableAppearance(h, {}),
    },
    {
      id: "filter",
      title: "Truncation and an empty state",
      description:
        "textOverflow truncate cuts long text to one line, align end lines up figures, and emptyState shows when no row is left. Type to filter.",
      code: tableFilterCode,
      render: (h) => TableFilter(h, {}),
    },
  ],
};
