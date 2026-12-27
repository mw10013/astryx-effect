import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "TabMenu",
  description:
    "A tab-shaped menu after a tab strip, holding the tabs the strip has no room for.",
  examples: [
    {
      id: "overflow",
      title: "More tabs in a menu",
      description:
        "Picking an option selects it like a tab: the trigger takes its label and the indicator, and the text below follows.",
      file: "TabMenuOverflow",
    },
  ],
};
