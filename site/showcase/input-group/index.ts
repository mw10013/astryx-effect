import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "InputGroup",
  description:
    "An input joined in one row with text and button addons, under one label.",
  examples: [
    {
      id: "price",
      title: "Currency",
      description:
        "A price between a $ prefix and a USD suffix; a value that is not a price shows the group's error.",
      file: "InputGroupPrice",
    },
    {
      id: "filter-bar",
      title: "Search and filter bar",
      description:
        "A Selector, a search TextInput and a Button join one row; each input is named by the group's label and its own.",
      file: "InputGroupFilterBar",
    },
    {
      id: "states",
      title: "Sizes, disabled and status",
      description:
        "The group's size reaches each member, its disabled state disables them all, and its status message draws below the row.",
      file: "InputGroupStates",
    },
  ],
};
