import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "Stepper",
  description: "The progress through an ordered flow, such as a wizard.",
  examples: [
    {
      id: "clickable",
      title: "Pressable steps",
      description:
        "onStepPress sends the pressed step's index, and the app decides whether to go there. In a narrow box the labels give way to the current one between Previous and Next. Drag the card's corner to resize it.",
      file: "StepperPressable",
    },
    {
      id: "basic",
      title: "Basic",
      description: "Without onStepPress the steps only show progress.",
      file: "StepperBasic",
    },
    {
      id: "vertical",
      title: "Vertical, with content",
      description:
        "children draws a step's form under its label. Here only the current step has one.",
      file: "StepperVertical",
    },
    {
      id: "on-track",
      title: "On the track, with statuses",
      description:
        "indicatorPosition on-track draws each indicator on the connector. status says how a step came out, indicator takes an icon, and endContent sits after the label.",
      file: "StepperOnTrack",
    },
  ],
};
