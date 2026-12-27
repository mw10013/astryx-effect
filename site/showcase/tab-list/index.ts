import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "TabList",
  description:
    "A strip of tabs that selects one value, moved through with the arrow keys.",
  examples: [
    {
      id: "panels",
      title: "Switching panes",
      description:
        "The model holds the selected tab, and the text below follows it.",
      file: "TabListPanels",
    },
    {
      id: "sizes",
      title: "Sizes",
      description: "Small, medium and large strips.",
      file: "TabListSizes",
    },
    {
      id: "icons",
      title: "Icons, counts and a disabled tab",
      description:
        "A fill layout sharing the strip's width, with an icon before each label, a count after one, and a disabled tab that takes focus but cannot be selected.",
      file: "TabListIcons",
    },
  ],
};
