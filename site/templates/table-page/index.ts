import { ToastViewport } from "astryx-effect/Toast.ts";

import type { Template } from "#site/templates.ts";

import { TablePage } from "./TablePage.ts";
import code from "./TablePage.ts?raw";

export const template: Template = {
  slug: "table-page",
  name: "Table - Basic",
  description:
    "An invoice's line items, narrowed by billing basis and a search, with totals that follow the visible lines and a detail card per line.",
  code,
  // The page shows toasts, so it sits inside a ToastViewport.
  render: (h) => ToastViewport(h, { view: () => TablePage(h, {}) }),
};
