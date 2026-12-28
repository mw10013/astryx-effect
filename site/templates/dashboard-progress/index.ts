import { ToastViewport } from "astryx-effect/Toast.ts";

import type { Template } from "#site/templates.ts";

import { DashboardProgress } from "./DashboardProgress.ts";
import code from "./DashboardProgress.ts?raw";

export const template: Template = {
  slug: "dashboard-progress",
  name: "Dashboard - Project Status",
  description:
    "A project status dashboard with a milestone timeline against a today marker, a completion donut, a burndown, a risk list and a per-owner workstream table. A release-phase control filters the timeline, risks and table.",
  code,
  // The page shows toasts, so it sits inside a ToastViewport.
  render: (h) => ToastViewport(h, { view: () => DashboardProgress(h, {}) }),
};
