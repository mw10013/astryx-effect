import type { Showcase } from "#site/showcase.ts";

import { DropdownMenuActions } from "./examples/DropdownMenuActions.ts";
import dropdownMenuActionsCode from "./examples/DropdownMenuActions.ts?raw";
import { DropdownMenuIconTrigger } from "./examples/DropdownMenuIconTrigger.ts";
import dropdownMenuIconTriggerCode from "./examples/DropdownMenuIconTrigger.ts?raw";
import { DropdownMenuRadio } from "./examples/DropdownMenuRadio.ts";
import dropdownMenuRadioCode from "./examples/DropdownMenuRadio.ts?raw";

export const showcase: Showcase = {
  slug: "dropdown-menu",
  name: "DropdownMenu",
  description:
    "A menu of actions that opens from a button, with the keyboard, typeahead and placement handled by the kit.",
  examples: [
    {
      id: "actions",
      title: "Actions",
      description:
        "Rows with a shortcut, a disabled row, a divider and a destructive row; picking one closes the menu and returns focus to the trigger.",
      code: dropdownMenuActionsCode,
      render: (h) => DropdownMenuActions(h, {}),
    },
    {
      id: "radio",
      title: "Radio group",
      description:
        "The checked row comes from the model, which each pick updates.",
      code: dropdownMenuRadioCode,
      render: (h) => DropdownMenuRadio(h, {}),
    },
    {
      id: "icon-trigger",
      title: "Icon trigger",
      description:
        "renderTrigger draws any control, here an icon button, with the menu aligned to its end.",
      code: dropdownMenuIconTriggerCode,
      render: (h) => DropdownMenuIconTrigger(h, {}),
    },
  ],
};
