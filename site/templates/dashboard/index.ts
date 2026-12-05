import { ToastViewport } from "astryx-effect/Toast.ts";

import type { Template } from "#site/templates.ts";

import { Dashboard } from "./Dashboard.ts";
import code from "./Dashboard.ts?raw";

export const template: Template = {
  slug: "dashboard",
  name: "Dashboard - Analytics",
  description:
    "An analytics dashboard with an active-users chart, metric cards with sparklines, demographic breakdowns and top-pages and top-events tables.",
  code,
  // The page shows toasts, so it sits inside a ToastViewport.
  render: (h) => ToastViewport(h, { view: () => Dashboard(h, {}) }),
};
