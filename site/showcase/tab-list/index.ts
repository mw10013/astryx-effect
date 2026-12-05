import type { Showcase } from "#site/showcase.ts";

import { TabListIcons } from "./examples/TabListIcons.ts";
import tabListIconsCode from "./examples/TabListIcons.ts?raw";
import { TabListPanels } from "./examples/TabListPanels.ts";
import tabListPanelsCode from "./examples/TabListPanels.ts?raw";
import { TabListSizes } from "./examples/TabListSizes.ts";
import tabListSizesCode from "./examples/TabListSizes.ts?raw";

export const showcase: Showcase = {
  slug: "tab-list",
  name: "TabList",
  description:
    "A strip of tabs that selects one value, moved through with the arrow keys.",
  examples: [
    {
      id: "panels",
      title: "Switching panes",
      description:
        "The model holds the selected tab, and the text below follows it.",
      code: tabListPanelsCode,
      render: (h) => TabListPanels(h, {}),
    },
    {
      id: "sizes",
      title: "Sizes",
      description: "Small, medium and large strips.",
      code: tabListSizesCode,
      render: (h) => TabListSizes(h, {}),
    },
    {
      id: "icons",
      title: "Icons, counts and a disabled tab",
      description:
        "A fill layout sharing the strip's width, with an icon before each label, a count after one, and a disabled tab that takes focus but cannot be selected.",
      code: tabListIconsCode,
      render: (h) => TabListIcons(h, {}),
    },
  ],
};
