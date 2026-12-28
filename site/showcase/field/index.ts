import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "Field",
  description:
    "A label, description and message around a group of controls. A single input draws its own, so it needs no Field.",
  examples: [
    {
      id: "plan",
      title: "Cards in a form",
      description:
        "The label names the group of SelectableCards. Continue with none picked shows the error.",
      file: "FieldPlan",
    },
    {
      id: "schedule",
      title: "Segmented control",
      description:
        "A SegmentedControl draws no label of its own, so Field gives it one, with a description that follows the pick.",
      file: "FieldSchedule",
    },
  ],
};
