import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "Dialog",
  description:
    "A modal overlay that blocks the page until the user responds, opened from a trigger whose open state lives in the model.",
  examples: [
    {
      id: "confirm",
      title: "Confirm",
      description:
        "A header with a close button, a body and a footer; Escape, the backdrop, Cancel and the close button all ask to close, and focus returns to the trigger.",
      file: "DialogConfirm",
    },
    {
      id: "form",
      title: "Form",
      description:
        "Focus moves to the first field on open; with disablePointerDismissal, a press outside keeps the draft. Save commits it, and closing any other way discards it.",
      file: "DialogForm",
    },
    {
      id: "alert",
      title: "Alert dialog",
      description:
        "AlertDialog draws the same look with role alertdialog, and a press on the backdrop does not ask to close.",
      file: "AlertDialogConfirm",
    },
  ],
};
