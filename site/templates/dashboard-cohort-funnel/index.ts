import { ToastViewport } from "astryx-effect/Toast.ts";

import type { Template } from "#site/templates.ts";

import { DashboardCohortFunnel } from "./DashboardCohortFunnel.ts";
import code from "./DashboardCohortFunnel.ts?raw";

export const template: Template = {
  slug: "dashboard-cohort-funnel",
  name: "Dashboard - Funnel & Cohort",
  description:
    "Funnel and cohort analytics: a staged conversion funnel with the drop-off at each step, conversion rates over time, and a cohort matrix of weekly retention drawn as a heatmap.",
  code,
  // The page shows toasts, so it sits inside a ToastViewport.
  render: (h) => ToastViewport(h, { view: () => DashboardCohortFunnel(h, {}) }),
};
