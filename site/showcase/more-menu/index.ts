import type { Showcase } from "#site/showcase.ts";

import { MoreMenuActions } from "./examples/MoreMenuActions.ts";
import moreMenuActionsCode from "./examples/MoreMenuActions.ts?raw";
import { MoreMenuRows } from "./examples/MoreMenuRows.ts";
import moreMenuRowsCode from "./examples/MoreMenuRows.ts?raw";

export const showcase: Showcase = {
  slug: "more-menu",
  name: "MoreMenu",
  description:
    "A three-dot button that opens a menu of secondary actions, with the keyboard, typeahead and placement handled by the kit.",
  examples: [
    {
      id: "actions",
      title: "Actions",
      description:
        "Rows with a shortcut, a disabled row, a divider and a destructive row; the trigger's tooltip is its label.",
      code: moreMenuActionsCode,
      render: (h) => MoreMenuActions(h, {}),
    },
    {
      id: "rows",
      title: "Per row",
      description:
        "One small menu per row, each keyed and named for its row, aligned to the trigger's end.",
      code: moreMenuRowsCode,
      render: (h) => MoreMenuRows(h, {}),
    },
  ],
};
