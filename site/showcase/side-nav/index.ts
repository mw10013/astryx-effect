import type { Showcase } from "#site/showcase.ts";

import { SideNavHeadingMenu } from "./examples/SideNavHeadingMenu.ts";
import sideNavHeadingMenuCode from "./examples/SideNavHeadingMenu.ts?raw";
import { SideNavIcons } from "./examples/SideNavIcons.ts";
import sideNavIconsCode from "./examples/SideNavIcons.ts?raw";
import { SideNavNested } from "./examples/SideNavNested.ts";
import sideNavNestedCode from "./examples/SideNavNested.ts?raw";
import { SideNavPages } from "./examples/SideNavPages.ts";
import sideNavPagesCode from "./examples/SideNavPages.ts?raw";
import { SideNavRail } from "./examples/SideNavRail.ts";
import sideNavRailCode from "./examples/SideNavRail.ts?raw";
import { SideNavSections } from "./examples/SideNavSections.ts";
import sideNavSectionsCode from "./examples/SideNavSections.ts?raw";
import { SideNavStates } from "./examples/SideNavStates.ts";
import sideNavStatesCode from "./examples/SideNavStates.ts?raw";

export const showcase: Showcase = {
  slug: "side-nav",
  name: "SideNav",
  description:
    "A side navigation landmark of SideNavItem rows, grouped in SideNavSections under a SideNavHeading, with the current page filled in neutral. It collapses to an icon rail and resizes by its edge.",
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
    {
      id: "sections",
      title: "Heading and sections",
      description:
        "A linked heading with an icon, a section whose header is hidden but still names its group, and a titled one.",
      code: sideNavSectionsCode,
      render: (h) => SideNavSections(h, {}),
    },
    {
      id: "heading-menu",
      title: "Heading menu",
      description:
        "The whole heading opens a NavHeadingMenu of links, here an organization switcher; the panel covers the heading and repeats it, and a press on that copy closes it.",
      code: sideNavHeadingMenuCode,
      render: (h) => SideNavHeadingMenu(h, {}),
    },
    {
      id: "nested",
      title: "Nested rows and actions",
      description:
        "Each workspace row opens and closes its chats; each chat has a pin button at its end, and the row rings while its link has focus.",
      code: sideNavNestedCode,
      render: (h) => SideNavNested(h, {}),
    },
    {
      id: "rail",
      title: "Collapse and resize",
      description:
        "The button in the footer narrows the nav to an icon rail, where hovering or focusing the heading or a row shows its name and a row with children opens them in a flyout, and the handle on its end edge resizes it by drag or arrow keys; the model holds both.",
      code: sideNavRailCode,
      render: (h) => SideNavRail(h, {}),
    },
  ],
};
