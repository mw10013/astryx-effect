import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "Selector",
  description:
    "A labelled select that opens a list of options and sends the one picked.",
  examples: [
    {
      id: "theme",
      title: "Pick",
      description:
        "Picking an option, by click, arrow keys or typing its name, updates the model.",
      file: "SelectorTheme",
    },
    {
      id: "placeholder",
      title: "Placeholder, clear button and disabled option",
      description:
        "With no value the trigger shows the placeholder; a disabled option cannot be picked. The clear button takes the pick away.",
      file: "SelectorPlaceholder",
    },
    {
      id: "sizes",
      title: "Sizes",
      description: "Small, medium and large.",
      file: "SelectorSizes",
    },
    {
      id: "states",
      title: "Read-only and disabled",
      file: "SelectorStates",
    },
  ],
};
