import { ToastViewport } from "astryx-effect/Toast.ts";

import type { Template } from "#site/templates.ts";

import { FormWizardVertical } from "./FormWizardVertical.ts";
import code from "./FormWizardVertical.ts?raw";

export const template: Template = {
  slug: "form-wizard-vertical",
  name: "Vertical Wizard",
  description:
    "Multi-step wizard with the steps in a fixed left rail that stays visible while the form scrolls, plus a side panel whose guidance follows the focused field. Suits long or unequal steps carrying uploads, previews, and dense review metadata. As width tightens the guidance drops first, then the rail rotates into a horizontal stepper above the form.",
  code,
  // The page shows a toast, so it sits inside a ToastViewport.
  render: (h) => ToastViewport(h, { view: () => FormWizardVertical(h, {}) }),
};
