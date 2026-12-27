import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "Toolbar",
  description:
    "A row of controls that takes one stop in the tab order and moves focus between them with the arrow keys.",
  examples: [
    {
      id: "actions",
      title: "Actions",
      description:
        "Start and end slots of buttons drawn from the kit's parts; each click updates the model.",
      file: "ToolbarActions",
    },
    {
      id: "three-lanes",
      title: "Three lanes",
      description:
        "A center slot keeps the title centered between the start and end controls, on a section with a bottom divider.",
      file: "ToolbarThreeLanes",
    },
    {
      id: "vertical",
      title: "Vertical",
      description:
        "A vertical toolbar moves with Up and Down; the disabled item keeps its place in the order.",
      file: "ToolbarVertical",
    },
  ],
};
