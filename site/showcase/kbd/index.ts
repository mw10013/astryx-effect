import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "Kbd",
  description:
    "A keyboard shortcut, one key cap per key, read as one name by assistive tech.",
  examples: [
    {
      id: "shortcuts",
      title: "Shortcuts",
      description:
        "keys joins key names with +. mod is Command on a Mac and Control elsewhere; modifiers draw as symbols on a Mac. Two shortcuts under one parent each take a key.",
      file: "KbdShortcuts",
    },
    {
      id: "search",
      title: "A live shortcut",
      description:
        "Press the shortcut it shows: Command or Control with K opens search, and Escape closes it.",
      file: "KbdSearch",
    },
    {
      id: "menu",
      title: "In a menu",
      description: "Each menu item shows its shortcut as endContent.",
      file: "KbdMenu",
    },
  ],
};
