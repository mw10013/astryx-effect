import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "CheckboxList",
  description:
    "A labelled group of checkboxes that turns several options on or off, its values held in your model.",
  examples: [
    {
      id: "toppings",
      title: "Pick several",
      description:
        "A click on a checkbox or its row's text, or Space, toggles it; the model holds the picked values.",
      file: "CheckboxListToppings",
    },
    {
      id: "select-all",
      title: "Select all",
      description:
        "A parent row, mixed while some rows are on, that turns every enabled row on or off.",
      file: "CheckboxListSelectAll",
    },
    {
      id: "states",
      title: "Error and disabled",
      description:
        "A required list that shows its error until a day is picked, and a disabled list with its reason as a title.",
      file: "CheckboxListStates",
    },
  ],
};
