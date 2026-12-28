import type { Template } from "#site/templates.ts";

import { TableComparison } from "./TableComparison.ts";
import code from "./TableComparison.ts?raw";

export const template: Template = {
  slug: "table-comparison",
  name: "Table - Comparison",
  description:
    "Language models compared side by side: a column each, picked from its heading, with grouped criteria down a pinned column and the best figure of each row marked.",
  code,
  render: (h) => TableComparison(h, {}),
};
