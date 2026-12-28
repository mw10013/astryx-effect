import { ToastViewport } from "astryx-effect/Toast.ts";

import type { Template } from "#site/templates.ts";

import { SimpleTable } from "./SimpleTable.ts";
import code from "./SimpleTable.ts?raw";

export const template: Template = {
  slug: "table",
  name: "Simple Table",
  description:
    "Flat row collection where columns sort, rows select into a bulk-action toolbar, and each row carries an overflow menu. Sortable but ungrouped, with no detail pane, the baseline shape.",
  code,
  // The page shows toasts, so it sits inside a ToastViewport.
  render: (h) => ToastViewport(h, { view: () => SimpleTable(h, {}) }),
};
