import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "TopNavMegaMenu",
  description:
    "A top nav item that opens a wide panel of links on hover or a press, with TopNavMegaMenuItems and a TopNavMegaMenuFeaturedCard.",
  examples: [
    {
      id: "actions",
      title: "Panel actions",
      file: "TopNavMegaMenuActions",
      description:
        "Select a button to run an action and close the panel. The current open state is reported to the app.",
    },
    {
      id: "products",
      title: "Links and a featured card",
      description:
        "Two mega menus, whose panels open below the whole bar. Picking a link closes the panel.",
      file: "TopNavMegaMenuProducts",
    },
    {
      id: "drawer",
      title: "In a phone drawer",
      description:
        "The row AppShell's phone drawer draws, which opens its links inline.",
      file: "TopNavMegaMenuDrawer",
    },
  ],
};
