import type { Showcase } from "#site/showcase.ts";

import { InputGroupFilterBar } from "./examples/InputGroupFilterBar.ts";
import inputGroupFilterBarCode from "./examples/InputGroupFilterBar.ts?raw";
import { InputGroupPrice } from "./examples/InputGroupPrice.ts";
import inputGroupPriceCode from "./examples/InputGroupPrice.ts?raw";
import { InputGroupSearch } from "./examples/InputGroupSearch.ts";
import inputGroupSearchCode from "./examples/InputGroupSearch.ts?raw";
import { InputGroupStates } from "./examples/InputGroupStates.ts";
import inputGroupStatesCode from "./examples/InputGroupStates.ts?raw";

export const showcase: Showcase = {
  slug: "input-group",
  name: "InputGroup",
  description:
    "An input joined in one row with text and button addons, under one label.",
  examples: [
    {
      id: "price",
      title: "Currency",
      description:
        "A price between a $ prefix and a USD suffix; a value that is not a price shows the group's error.",
      code: inputGroupPriceCode,
      render: (h) => InputGroupPrice(h, {}),
    },
    {
      id: "search",
      title: "Search with a button",
      description: "A Button addon joins the row and takes the group's size.",
      code: inputGroupSearchCode,
      render: (h) => InputGroupSearch(h, {}),
    },
    {
      id: "filter-bar",
      title: "Search and filter bar",
      description:
        "A Selector, a search TextInput and a Button join one row; each input is named by the group's label and its own.",
      code: inputGroupFilterBarCode,
      render: (h) => InputGroupFilterBar(h, {}),
    },
    {
      id: "states",
      title: "Sizes, disabled and status",
      description:
        "The group's size reaches each member, its disabled state disables them all, and its status message draws below the row.",
      code: inputGroupStatesCode,
      render: (h) => InputGroupStates(h, {}),
    },
  ],
};
