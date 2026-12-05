import type { Showcase } from "#site/showcase.ts";

import { ToastPosition } from "./examples/ToastPosition.ts";
import toastPositionCode from "./examples/ToastPosition.ts?raw";
import { ToastTypes } from "./examples/ToastTypes.ts";
import toastTypesCode from "./examples/ToastTypes.ts?raw";
import { ToastUndo } from "./examples/ToastUndo.ts";
import toastUndoCode from "./examples/ToastUndo.ts?raw";

export const showcase: Showcase = {
  slug: "toast",
  name: "Toast",
  description:
    "A short notification that a ToastViewport stacks in a corner; any component inside the viewport's view shows one with $.send(ToastProvider, showToast(...)).",
  examples: [
    {
      id: "types",
      title: "Info and error",
      description:
        "An info toast closes after five seconds; an error stays until its close button, Escape on it, or a swipe dismisses it.",
      code: toastTypesCode,
      render: (h) => ToastTypes(h, {}),
    },
    {
      id: "undo",
      title: "Undo",
      description:
        "The viewport's endContent draws an Undo button on the kit's close part, which closes the toast and sends the page a message.",
      code: toastUndoCode,
      render: (h) => ToastUndo(h, {}),
    },
    {
      id: "position",
      title: "Position",
      description:
        "The stack sits in any corner, newest nearest the edge; past maxVisible, the oldest wait until a newer one closes.",
      code: toastPositionCode,
      render: (h) => ToastPosition(h, {}),
    },
  ],
};
