import type { Template } from "#site/templates.ts";

import { Settings } from "./Settings.ts";
import code from "./Settings.ts?raw";

export const template: Template = {
  slug: "settings",
  name: "Settings, form",
  description:
    "An account settings page: a section nav beside three groups of fields, under a title with a settings search; the nav turns into tabs on a narrow page.",
  code,
  render: (h) => Settings(h, {}),
};
