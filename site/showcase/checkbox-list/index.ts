import type { Showcase } from "#site/showcase.ts";

import { CheckboxListSelectAll } from "./examples/CheckboxListSelectAll.ts";
import checkboxListSelectAllCode from "./examples/CheckboxListSelectAll.ts?raw";
import { CheckboxListStates } from "./examples/CheckboxListStates.ts";
import checkboxListStatesCode from "./examples/CheckboxListStates.ts?raw";
import { CheckboxListToppings } from "./examples/CheckboxListToppings.ts";
import checkboxListToppingsCode from "./examples/CheckboxListToppings.ts?raw";

export const showcase: Showcase = {
  slug: "checkbox-list",
  name: "CheckboxList",
  description:
    "A labelled group of checkboxes that turns several options on or off, its values held in your model.",
  examples: [
    {
      id: "toppings",
      title: "Pick several",
      description:
        "A click on a checkbox or its row's text, or Space, toggles it; the model holds the picked values.",
      code: checkboxListToppingsCode,
      render: (h) => CheckboxListToppings(h, {}),
    },
    {
      id: "select-all",
      title: "Select all",
      description:
        "A parent row, mixed while some rows are on, that turns every enabled row on or off.",
      code: checkboxListSelectAllCode,
      render: (h) => CheckboxListSelectAll(h, {}),
    },
    {
      id: "states",
      title: "Error and disabled",
      description:
        "A required list that shows its error until a day is picked, and a disabled list with its reason as a title.",
      code: checkboxListStatesCode,
      render: (h) => CheckboxListStates(h, {}),
    },
  ],
};
