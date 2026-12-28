import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "CommandPalette",
  description:
    "A searchable list of commands in a dialog, opened by a shortcut and run with Enter.",
  examples: [
    {
      id: "shortcut",
      title: "Opened by Cmd+K or Ctrl+K",
      description:
        "The app holds open. Picking a command sends one message, which runs it and closes the palette.",
      file: "CommandPaletteShortcut",
    },
    {
      id: "groups",
      title: "Groups, icons and shortcuts",
      description:
        "group lists commands under a heading, and shortcut shows a command's own keys. A disabled command can't be picked.",
      file: "CommandPaletteGroups",
    },
  ],
};
