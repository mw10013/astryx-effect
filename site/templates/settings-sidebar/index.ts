import { ToastViewport } from "astryx-effect/Toast.ts";

import type { Template } from "#site/templates.ts";

import { SettingsSidebar } from "./SettingsSidebar.ts";
import code from "./SettingsSidebar.ts?raw";

export const template: Template = {
  slug: "settings-sidebar",
  name: "Settings - Panels",
  description:
    "An account settings page: a side nav of sections beside the selected one's rows, edited in place, that drills down from a menu on a phone.",
  code,
  // The page shows toasts, so it sits inside a ToastViewport.
  render: (h) => ToastViewport(h, { view: () => SettingsSidebar(h, {}) }),
};
