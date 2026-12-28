import { ToastViewport } from "astryx-effect/Toast.ts";

import type { Template } from "#site/templates.ts";

import { FormWizardDialog } from "./FormWizardDialog.ts";
import code from "./FormWizardDialog.ts?raw";

export const template: Template = {
  slug: "form-wizard-dialog",
  name: "Dialog Wizard",
  description:
    "Step through a short flow in a dialog launched from the page underneath, which stays where it was. Compact step markers and a pinned action row inside a constrained width. Best for two to four short steps, where losing the context underneath would cost more than the flow is worth.",
  code,
  // The page shows toasts, so it sits inside a ToastViewport.
  render: (h) => ToastViewport(h, { view: () => FormWizardDialog(h, {}) }),
};
