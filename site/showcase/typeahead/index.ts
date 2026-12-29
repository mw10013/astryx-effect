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
      id: "server-search",
      title: "Search on a server",
      description:
        "`props.search` turns off the field's own filter. `Queried` carries an `id` and the text once typing rests, and the app answers with that `id`; an answer to an older question changes nothing. Until the answer comes, the last matches stay but can't be picked. Type \"offline\" for a failed search.",
      file: "TypeaheadServerSearch",
    },
    {
      id: "people",
      title: "Icons, descriptions and groups",
      description:
        "Items without a group come first. `menu` puts text above or below the list, and `ChangedOpen` says when the list opens and closes.",
      file: "TypeaheadPeople",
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
