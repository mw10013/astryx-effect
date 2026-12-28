import type { Template } from "#site/templates.ts";

import { Blank } from "./Blank.ts";
import code from "./Blank.ts?raw";

export const template: Template = {
  slug: "blank",
  name: "Blank",
  description:
    "Bare scaffold: one heading slot, one empty content region, no navigation and no chrome. The starting point when every other layout imposes more structure than wanted.",
  code,
  render: (h) => Blank(h, {}),
};
