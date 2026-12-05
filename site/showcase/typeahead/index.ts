import type { Showcase } from "#site/showcase.ts";

import { TypeaheadEntriesOnFocus } from "./examples/TypeaheadEntriesOnFocus.ts";
import typeaheadEntriesOnFocusCode from "./examples/TypeaheadEntriesOnFocus.ts?raw";
import { TypeaheadPick } from "./examples/TypeaheadPick.ts";
import typeaheadPickCode from "./examples/TypeaheadPick.ts?raw";
import { TypeaheadSizes } from "./examples/TypeaheadSizes.ts";
import typeaheadSizesCode from "./examples/TypeaheadSizes.ts?raw";
import { TypeaheadStates } from "./examples/TypeaheadStates.ts";
import typeaheadStatesCode from "./examples/TypeaheadStates.ts?raw";

export const showcase: Showcase = {
  slug: "typeahead",
  name: "Typeahead",
  description:
    "A search field that filters a list as you type and sends the item picked.",
  examples: [
    {
      id: "pick",
      title: "Pick",
      description:
        "Typing filters the list. Arrow keys move, Enter picks, Escape closes. The picked value shows as a token; press it to search again.",
      code: typeaheadPickCode,
      render: (h) => TypeaheadPick(h, {}),
    },
    {
      id: "entries-on-focus",
      title: "Entries on focus",
      description:
        "With `hasEntriesOnFocus` the list opens on focus, before anything is typed. `startIcon` draws an icon before the input.",
      code: typeaheadEntriesOnFocusCode,
      render: (h) => TypeaheadEntriesOnFocus(h, {}),
    },
    {
      id: "sizes",
      title: "Sizes",
      description: "Small, medium and large.",
      code: typeaheadSizesCode,
      render: (h) => TypeaheadSizes(h, {}),
    },
    {
      id: "states",
      title: "Status, no results and disabled",
      code: typeaheadStatesCode,
      render: (h) => TypeaheadStates(h, {}),
    },
  ],
};
