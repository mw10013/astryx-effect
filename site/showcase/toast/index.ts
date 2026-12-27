import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "Toast",
  description:
    "A short notification that a ToastViewport stacks in a corner; any component inside the viewport's view shows one with $.send(ToastProvider, showToast(...)).",
  examples: [
    {
      id: "types",
      title: "Info and error",
      description:
        "An info toast closes after five seconds; an error stays until its close button, Escape on it, or a swipe dismisses it.",
      file: "ToastTypes",
    },
    {
      id: "undo",
      title: "Undo",
      description:
        "The viewport's endContent draws an Undo button on the kit's close part, which closes the toast and sends the page a message.",
      file: "ToastUndo",
    },
    {
      id: "position",
      title: "Position",
      description:
        "The stack sits in any corner, newest nearest the edge; past maxVisible, the oldest wait until a newer one closes.",
      file: "ToastPosition",
    },
  ],
};
