import type { Showcase } from "#site/showcase.ts";

import { AlertDialogConfirm } from "./examples/AlertDialogConfirm.ts";
import alertDialogConfirmCode from "./examples/AlertDialogConfirm.ts?raw";
import { DialogConfirm } from "./examples/DialogConfirm.ts";
import dialogConfirmCode from "./examples/DialogConfirm.ts?raw";
import { DialogForm } from "./examples/DialogForm.ts";
import dialogFormCode from "./examples/DialogForm.ts?raw";

export const showcase: Showcase = {
  slug: "dialog",
  name: "Dialog",
  description:
    "A modal overlay that blocks the page until the user responds, opened from a trigger whose open state lives in the model.",
  examples: [
    {
      id: "confirm",
      title: "Confirm",
      description:
        "A header with a close button, a body and a footer; Escape, the backdrop, Cancel and the close button all ask to close, and focus returns to the trigger.",
      code: dialogConfirmCode,
      render: (h) => DialogConfirm(h, {}),
    },
    {
      id: "form",
      title: "Form",
      description:
        "Focus moves to the first field on open; with disablePointerDismissal, a press outside keeps the draft. Save commits it, and closing any other way discards it.",
      code: dialogFormCode,
      render: (h) => DialogForm(h, {}),
    },
    {
      id: "alert",
      title: "Alert dialog",
      description:
        "AlertDialog draws the same look with role alertdialog, and a press on the backdrop does not ask to close.",
      code: alertDialogConfirmCode,
      render: (h) => AlertDialogConfirm(h, {}),
    },
  ],
};
