import { ToastViewport } from "astryx-effect/Toast.ts";

import type { Template } from "#site/templates.ts";

import { SettingsDialog } from "./SettingsDialog.ts";
import code from "./SettingsDialog.ts?raw";

export const template: Template = {
  slug: "settings-dialog",
  name: "Settings Dialog",
  description:
    "Preferences in a dialog over the page, with searchable section navigation, live previews of appearance choices and rebindable shortcuts.",
  code,
  render: (h) => ToastViewport(h, { view: () => SettingsDialog(h, {}) }),
};
