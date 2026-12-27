import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "ProgressBar",
  description:
    "How far a task has got, or that it is running, with a label and the value beside it.",
  examples: [
    {
      id: "upload",
      title: "Value",
      description:
        "The value lives in the Model; the fill slides to it and the value label follows.",
      file: "ProgressBarUpload",
    },
    {
      id: "indeterminate",
      title: "Indeterminate",
      description:
        "A null value is indeterminate: the fill slides along the track until a value arrives.",
      file: "ProgressBarIndeterminate",
    },
    {
      id: "marks",
      title: "Value text and marks",
      description:
        "valueText describes the value in the caller's words; marks draw targets on the track.",
      file: "ProgressBarMarks",
    },
    {
      id: "variants",
      title: "Variants",
      description:
        "Accent, success, warning and error fills, and a disabled bar for a canceled task.",
      file: "ProgressBarVariants",
    },
  ],
};
