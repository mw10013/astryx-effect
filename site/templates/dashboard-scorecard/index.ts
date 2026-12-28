import { ToastViewport } from "astryx-effect/Toast.ts";

import type { Template } from "#site/templates.ts";

import { DashboardScorecard } from "./DashboardScorecard.ts";
import code from "./DashboardScorecard.ts?raw";

export const template: Template = {
  slug: "dashboard-scorecard",
  name: "Dashboard - Scorecard",
  description:
    "An executive summary: headline numbers with their change over a chosen period, goal progress, trend charts against the prior period, and a rail of written commentary that folds into the page when narrow.",
  code,
  // The page shows toasts, so it sits inside a ToastViewport.
  render: (h) => ToastViewport(h, { view: () => DashboardScorecard(h, {}) }),
};
