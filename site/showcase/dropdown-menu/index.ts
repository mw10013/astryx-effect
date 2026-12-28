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
  ],
};
