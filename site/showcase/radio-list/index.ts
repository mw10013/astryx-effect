import type { Showcase } from "#site/showcase.ts";

import { RadioListHorizontal } from "./examples/RadioListHorizontal.ts";
import radioListHorizontalCode from "./examples/RadioListHorizontal.ts?raw";
import { RadioListPlan } from "./examples/RadioListPlan.ts";
import radioListPlanCode from "./examples/RadioListPlan.ts?raw";
import { RadioListStates } from "./examples/RadioListStates.ts";
import radioListStatesCode from "./examples/RadioListStates.ts?raw";

export const showcase: Showcase = {
  slug: "radio-list",
  name: "RadioList",
  description:
    "A labelled group of options where exactly one is picked, its value held in your model.",
  examples: [
    {
      id: "plan",
      title: "Pick one",
      description:
        "A click on a radio or its row's text, or the arrow keys, picks it; a disabled row is skipped.",
      code: radioListPlanCode,
      render: (h) => RadioListPlan(h, {}),
    },
    {
      id: "horizontal",
      title: "Horizontal",
      description: "Small radios laid out in a row.",
      code: radioListHorizontalCode,
      render: (h) => RadioListHorizontal(h, {}),
    },
    {
      id: "states",
      title: "Error, status and disabled",
      description:
        "A required list that shows its error until a speed is picked and a status after, and a disabled list with its reason as a title.",
      code: radioListStatesCode,
      render: (h) => RadioListStates(h, {}),
    },
  ],
};
