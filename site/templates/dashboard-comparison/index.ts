import { ToastViewport } from "astryx-effect/Toast.ts";

import type { Template } from "#site/templates.ts";

import { DashboardComparison } from "./DashboardComparison.ts";
import code from "./DashboardComparison.ts?raw";

export const template: Template = {
  slug: "dashboard-comparison",
  name: "Dashboard - Comparison",
  description:
    "Comparison-heavy analytics behind a filter bar: metric tiles with a sparkline and day, week, month and year deltas, a device trend, demographic breakdowns and acquisition channels.",
  code,
  // The page shows toasts, so it sits inside a ToastViewport.
  render: (h) => ToastViewport(h, { view: () => DashboardComparison(h, {}) }),
};
