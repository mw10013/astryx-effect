import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "Typeahead",
  description:
    "A search field that filters a list as you type and sends the item picked.",
  examples: [
    {
      id: "pick",
      title: "Pick",
      description:
        "Typing filters the list. Arrow keys move, Enter picks, Escape closes. The picked value shows as a token; press it to search again. A press on the field opens every item; set `props.openOnInputClick` to false to wait for an arrow key or typing.",
      file: "TypeaheadPick",
    },
    {
      id: "sizes",
      title: "Sizes",
      description: "Small, medium and large.",
      file: "TypeaheadSizes",
    },
    {
      id: "states",
      title: "Status, no results, read-only and disabled",
      file: "TypeaheadStates",
    },
  ],
};
