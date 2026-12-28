import { ToastViewport } from "astryx-effect/Toast.ts";

import type { Template } from "#site/templates.ts";

import { IncidentConsole } from "./IncidentConsole.ts";
import code from "./IncidentConsole.ts?raw";

export const template: Template = {
  slug: "incident-console",
  name: "Incident Console",
  description:
    "Filter incidents by status, inspect their timelines and advance each response in a resizable pane or a bottom sheet.",
  code,
  render: (h) => ToastViewport(h, { view: () => IncidentConsole(h, {}) }),
};
