import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "RadioList",
  description:
    "A labelled group of options where exactly one is picked, its value held in your model.",
  examples: [
    {
      id: "plan",
      title: "Pick one",
      description:
        "Click a plan or use the arrow keys to pick it. With isClearable, click the selected plan or press Space on it to clear it.",
      file: "RadioListPlan",
    },
    {
      id: "horizontal",
      title: "Horizontal",
      description: "Small radios laid out in a row.",
      file: "RadioListHorizontal",
    },
    {
      id: "states",
      title: "Error, status and disabled",
      description:
        "A required list that shows its error until a speed is picked and a status after, and a disabled list with its reason as a title.",
      file: "RadioListStates",
    },
  ],
};
