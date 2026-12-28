import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "Menubar",
  description:
    "A row of menus, such as File, Edit and View, that takes one stop in the tab order. Each menu is a DropdownMenu.",
  examples: [
    {
      id: "editor",
      title: "Editor",
      description:
        "Left and Right move along the bar. While a menu is open they move to the next one, and so does the pointer.",
      file: "MenubarEditor",
    },
    {
      id: "sizes",
      title: "Sizes",
      description: "Small, medium and large.",
      file: "MenubarSizes",
    },
    {
      id: "vertical",
      title: "Vertical",
      description:
        "Up and Down move along the bar, and the menus open beside it. The last menu is disabled.",
      file: "MenubarVertical",
    },
  ],
};
