import type { Template } from "#site/templates.ts";

import { SettingsSidebar } from "./SettingsSidebar.ts";
import code from "./SettingsSidebar.ts?raw";

export const template: Template = {
  slug: "settings-sidebar",
  name: "Settings, sidebar",
  description:
    "An account settings page: a side nav of sections beside the selected one's rows, edited in place, that drills down from a menu on a phone.",
  code,
  render: (h) => SettingsSidebar(h, {}),
};
