import { ToastViewport } from "astryx-effect/Toast.ts";

import type { Template } from "#site/templates.ts";

import { FormWizardInline } from "./FormWizardInline.ts";
import code from "./FormWizardInline.ts?raw";

export const template: Template = {
  slug: "form-wizard-inline",
  name: "Inline Wizard",
  description:
    "Accordion wizard stacking every step in one column: the active step expands in place while finished ones collapse to a single line carrying their result and a way back in. Steps that run themselves expand into a nested stepper that ticks check by check and halts the column where one fails. Best when later steps depend on what earlier ones decided.",
  code,
  // The page shows a toast, so it sits inside a ToastViewport.
  render: (h) => ToastViewport(h, { view: () => FormWizardInline(h, {}) }),
};
