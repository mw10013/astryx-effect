import { ToastViewport } from "astryx-effect/Toast.ts";

import type { Template } from "#site/templates.ts";

import { DashboardComposition } from "./DashboardComposition.ts";
import code from "./DashboardComposition.ts?raw";

export const template: Template = {
  slug: "dashboard-composition",
  name: "Dashboard - Portfolio",
  description:
    "A portfolio dashboard with balance and change tiles above a value-over-time chart beside the top assets, then market cards with sparklines and a trending-stocks table.",
  code,
  // The page shows toasts, so it sits inside a ToastViewport.
  render: (h) => ToastViewport(h, { view: () => DashboardComposition(h, {}) }),
};
