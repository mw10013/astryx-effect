import type { Showcase } from "#site/showcase.ts";

import { KbdMenu } from "./examples/KbdMenu.ts";
import kbdMenuCode from "./examples/KbdMenu.ts?raw";
import { KbdSearch } from "./examples/KbdSearch.ts";
import kbdSearchCode from "./examples/KbdSearch.ts?raw";
import { KbdShortcuts } from "./examples/KbdShortcuts.ts";
import kbdShortcutsCode from "./examples/KbdShortcuts.ts?raw";

export const showcase: Showcase = {
  slug: "kbd",
  name: "Kbd",
  description:
    "A keyboard shortcut, one key cap per key, read as one name by assistive tech.",
  examples: [
    {
      id: "shortcuts",
      title: "Shortcuts",
      description:
        "keys joins key names with +. mod is Command on a Mac and Control elsewhere; modifiers draw as symbols on a Mac. Two shortcuts under one parent each take a key.",
      code: kbdShortcutsCode,
      render: (h) => KbdShortcuts(h, {}),
    },
    {
      id: "search",
      title: "A live shortcut",
      description:
        "Press the shortcut it shows: Command or Control with K opens search, and Escape closes it.",
      code: kbdSearchCode,
      render: (h) => KbdSearch(h, {}),
    },
    {
      id: "menu",
      title: "In a menu",
      description: "Each menu item shows its shortcut as endContent.",
      code: kbdMenuCode,
      render: (h) => KbdMenu(h, {}),
    },
  ],
};
