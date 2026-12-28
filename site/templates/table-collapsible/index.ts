import type { Template } from "#site/templates.ts";

import { TableCollapsible } from "./TableCollapsible.ts";
import code from "./TableCollapsible.ts?raw";

export const template: Template = {
  slug: "table-collapsible",
  name: "Table - Collapsible",
  description:
    "Four kinds of financial account on one page, each in a collapsible card with a table of its own columns, and a balance chart that opens under any row.",
  code,
  render: (h) => TableCollapsible(h, {}),
};
