import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "SelectableCardGroup",
  description: "A labelled field for selecting one or more cards.",
  examples: [
    {
      id: "workspace-plan",
      title: "Workspace plan and add-ons",
      description:
        "Choose a plan and any number of add-ons. Select the same plan again to clear it.",
      file: "SelectableCardGroupPlans",
    },
  ],
};
