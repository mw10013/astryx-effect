import type { Showcase } from "#site/showcase.ts";

import { ContextMenuActions } from "./examples/ContextMenuActions.ts";
import contextMenuActionsCode from "./examples/ContextMenuActions.ts?raw";
import { ContextMenuRadio } from "./examples/ContextMenuRadio.ts";
import contextMenuRadioCode from "./examples/ContextMenuRadio.ts?raw";

export const showcase: Showcase = {
  slug: "context-menu",
  name: "ContextMenu",
  description:
    "A menu that opens at the pointer on a right click or a long press over an area, for actions on what is under it.",
  examples: [
    {
      id: "actions",
      title: "Actions",
      description:
        "The area takes focus, so the Menu key and Shift+F10 open it too; Escape closes it and focus returns to the area.",
      code: contextMenuActionsCode,
      render: (h) => ContextMenuActions(h, {}),
    },
    {
      id: "radio",
      title: "Small radio group",
      description:
        "Size sm rows in a radio group whose checked row comes from the model.",
      code: contextMenuRadioCode,
      render: (h) => ContextMenuRadio(h, {}),
    },
  ],
};
