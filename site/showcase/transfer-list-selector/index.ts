import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "TransferListSelector",
  description:
    "A field that opens a TransferList in a popup, for a form or a toolbar with little room.",
  examples: [
    {
      id: "immediate",
      title: "Applied as you go",
      description:
        "Each move updates the value at once, and the field counts what is selected.",
      file: "TransferListSelectorColumns",
    },
    {
      id: "staged",
      title: "Applied together",
      description:
        "With commitBehavior staged, moves wait for Apply. Cancel, Escape and a press outside drop them.",
      file: "TransferListSelectorStaged",
    },
  ],
};
