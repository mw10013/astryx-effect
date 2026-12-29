import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "SideNav",
  description:
    "A side navigation landmark of SideNavItem rows, grouped in SideNavSections under a SideNavHeading, with the current page filled in neutral. It collapses to an icon rail and resizes by its edge.",
  examples: [
    {
      id: "resizable",
      title: "Resizable sidebar",
      description:
        "Drag to resize. Release close to the start edge to collapse. The app saves the committed width locally.",
      file: "SideNavResizable",
    },
    {
      id: "heading-links",
      title: "Linked heading",
      description:
        "Follow the links on each line or open the menu from its own button.",
      file: "SideNavHeadingLinks",
    },
    {
      id: "pages",
      title: "Pages",
      description:
        "A click selects a page in the model; the selected row carries aria-current.",
      file: "SideNavPages",
    },
    {
      id: "icons",
      title: "Header, icons and footer",
      description:
        "An icon before each label, a count as end content, and a header and footer around the rows.",
      file: "SideNavIcons",
    },
    {
      id: "states",
      title: "Sizes and disabled",
      description:
        "Rows at sm, md and lg; a disabled row is a button that keeps its tab stop.",
      file: "SideNavStates",
    },
    {
      id: "sections",
      title: "Heading and sections",
      description:
        "A linked heading with an icon, a section whose header is hidden but still names its group, and a titled one.",
      file: "SideNavSections",
    },
    {
      id: "heading-menu",
      title: "Heading menu",
      description:
        "The whole heading opens a NavHeadingMenu, here an organization switcher whose rows send a message, with a note and a link below them; the panel covers the heading and repeats it, and a press on that copy closes it.",
      file: "SideNavHeadingMenu",
    },
    {
      id: "nested",
      title: "Nested rows and actions",
      description:
        "Each workspace row opens and closes its chats; each chat has a pin button at its end, and the row rings while its link has focus.",
      file: "SideNavNested",
    },
    {
      id: "rail",
      title: "Collapse and resize",
      description:
        "The button in the footer narrows the nav to an icon rail, where hovering or focusing the heading or a row shows its name and a row with children opens them in a flyout, and the handle on its end edge resizes it by drag or arrow keys; the model holds both.",
      file: "SideNavRail",
    },
  ],
};
