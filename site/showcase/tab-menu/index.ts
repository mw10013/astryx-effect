import type { Showcase } from "#site/showcase.ts";

import { TabMenuOverflow } from "./examples/TabMenuOverflow.ts";
import tabMenuOverflowCode from "./examples/TabMenuOverflow.ts?raw";

export const showcase: Showcase = {
  slug: "tab-menu",
  name: "TabMenu",
  description:
    "A tab-shaped menu after a tab strip, holding the tabs the strip has no room for.",
  examples: [
    {
      id: "overflow",
      title: "More tabs in a menu",
      description:
        "Picking an option selects it like a tab: the trigger takes its label and the indicator, and the text below follows.",
      code: tabMenuOverflowCode,
      render: (h) => TabMenuOverflow(h, {}),
    },
  ],
};
