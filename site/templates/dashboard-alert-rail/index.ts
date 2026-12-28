import type { Template } from "#site/templates.ts";

import { DashboardAlertRail } from "./DashboardAlertRail.ts";
import code from "./DashboardAlertRail.ts?raw";

export const template: Template = {
  slug: "dashboard-alert-rail",
  name: "Dashboard - Monitoring",
  description:
    "A service health monitor: status tiles with sparklines, latency and traffic charts over a switchable time window, 90-day uptime strips, and a rail of alerts and services that scrolls on its own and folds into the page when narrow.",
  code,
  render: (h) => DashboardAlertRail(h, {}),
};
