import { ToastViewport } from "astryx-effect/Toast.ts";

import type { Template } from "#site/templates.ts";

import { FormWizard } from "./FormWizard.ts";
import code from "./FormWizard.ts?raw";

export const template: Template = {
  slug: "form-wizard",
  name: "Form Wizard",
  description:
    "Linear multi-step form that moves through one panel at a time, with a horizontal progress track pinned above, so every step keeps the full content width for its fields. Each advance is validated, and a step left broken stays flagged to jump back to.",
  code,
  // The page shows toasts, so it sits inside a ToastViewport.
  render: (h) => ToastViewport(h, { view: () => FormWizard(h, {}) }),
};
