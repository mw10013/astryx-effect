import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "containerReveal",
  description:
    "Two styles that show content, such as a row's actions, while the pointer or the focus is in its container. A finger, which cannot hover, always sees it.",
  examples: [
    {
      id: "row-actions",
      title: "Row actions",
      description:
        "Hover a file, or Tab to its actions. containerReveal goes on the row and revealedContent on the actions. hoverDelay keeps the list quiet while the pointer crosses it, and isRevealInverted hides the size the actions replace.",
      file: "ContainerRevealRows",
    },
    {
      id: "hold",
      title: "Hold a row open or shut",
      description:
        "forceState holds the whole container, such as a row whose menu is open, and forceVisibility one element of it. isLayoutPreserved keeps the button's room, so nothing moves.",
      file: "ContainerRevealHeld",
    },
  ],
};
