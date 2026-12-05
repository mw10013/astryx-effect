import type { Showcase } from "#site/showcase.ts";

import { SideNavIcons } from "./examples/SideNavIcons.ts";
import sideNavIconsCode from "./examples/SideNavIcons.ts?raw";
import { SideNavPages } from "./examples/SideNavPages.ts";
import sideNavPagesCode from "./examples/SideNavPages.ts?raw";
import { SideNavStates } from "./examples/SideNavStates.ts";
import sideNavStatesCode from "./examples/SideNavStates.ts?raw";

export const showcase: Showcase = {
  slug: "side-nav",
  name: "SideNav",
  description:
    "A side navigation landmark of SideNavItem rows, with the current page filled in neutral.",
  examples: [
    {
      id: "pages",
      title: "Pages",
      description:
        "A click selects a page in the model; the selected row carries aria-current.",
      code: sideNavPagesCode,
      render: (h) => SideNavPages(h, {}),
    },
    {
      id: "icons",
      title: "Header, icons and footer",
      description:
        "An icon before each label, a count as end content, and a header and footer around the rows.",
      code: sideNavIconsCode,
      render: (h) => SideNavIcons(h, {}),
    },
    {
      id: "states",
      title: "Sizes and disabled",
      description:
        "Rows at sm, md and lg; a disabled row is a button that keeps its tab stop.",
      code: sideNavStatesCode,
      render: (h) => SideNavStates(h, {}),
    },
  ],
};
