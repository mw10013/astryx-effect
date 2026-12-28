import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "DropdownMenu",
  description:
    "A menu of actions that opens from a button, with the keyboard, typeahead and placement handled by the kit. For an icon trigger, use MoreMenu.",
  examples: [
    {
      id: "actions",
      title: "Actions",
      description:
        "Rows with a shortcut, a disabled row, a divider and a destructive row; picking one closes the menu and returns focus to the trigger.",
      file: "DropdownMenuActions",
    },
    {
      id: "radio",
      title: "Radio group",
      description:
        "The checked row comes from the model, which each pick updates.",
      file: "DropdownMenuRadio",
    },
    {
      id: "checkboxes",
      title: "Checkbox rows and groups",
      description:
        "Checkbox rows with an icon and a shortcut stay open to toggle several; each group's title names it, and arrow keys skip it.",
      file: "DropdownMenuCheckboxes",
    },
    {
      id: "filter",
      title: "Filter field",
      description:
        "Focus stays in the field while the arrow keys move through the labels that match; a name that is new adds a row that creates it.",
      file: "DropdownMenuFilter",
    },
    {
      id: "header",
      title: "Header, footer and a row that stays",
      description:
        "A title and a count hold still while the folders scroll, and so does Create folder, a row the arrow keys and typeahead reach.",
      file: "DropdownMenuHeader",
    },
    {
      id: "rows",
      title: "Icons, descriptions and links",
      description:
        "Rows with an icon or a line below the label, a row that stays open to report Copied, and link rows that Enter follows.",
      file: "DropdownMenuRows",
    },
    {
      id: "submenu",
      title: "Submenu",
      description:
        "A submenu row opens a menu of its own beside it, on hover, a press or the right arrow; the model holds its open too.",
      file: "DropdownMenuSubMenu",
    },
    {
      id: "submenu-loading",
      title: "Submenu that loads",
      description:
        "The first open loads the people, with a spinner on the row that a screen reader hears; the submenu has a width and a filter field of its own.",
      file: "DropdownMenuSubMenuLoading",
    },
  ],
};
