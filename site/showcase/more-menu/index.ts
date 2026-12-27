import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "MoreMenu",
  description:
    "A three-dot button that opens a menu of secondary actions, with the keyboard, typeahead and placement handled by the kit.",
  examples: [
    {
      id: "actions",
      title: "Actions",
      description:
        "Rows with a shortcut, a disabled row, a divider and a destructive row; the trigger's tooltip is its label.",
      file: "MoreMenuActions",
    },
    {
      id: "rows",
      title: "Per row",
      description:
        "One small menu per row, each keyed and named for its row, aligned to the trigger's end.",
      file: "MoreMenuRows",
    },
  ],
};
