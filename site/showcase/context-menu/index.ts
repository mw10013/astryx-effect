import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "ContextMenu",
  description:
    "A menu that opens at the pointer on a right click or a long press over an area, for actions on what is under it.",
  examples: [
    {
      id: "actions",
      title: "Actions",
      description:
        "The area takes focus, so the Menu key and Shift+F10 open it too; Escape closes it and focus returns to the area.",
      file: "ContextMenuActions",
    },
    {
      id: "radio",
      title: "Small radio group",
      description:
        "Size sm rows in a radio group whose checked row comes from the model.",
      file: "ContextMenuRadio",
    },
    {
      id: "prose",
      title: "Inline area",
      description:
        "A reference inside a sentence opens the menu, whose checkbox rows sit under a title and stay open.",
      file: "ContextMenuProse",
    },
  ],
};
