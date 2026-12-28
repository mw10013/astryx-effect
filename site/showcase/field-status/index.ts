import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "FieldStatus",
  description:
    "The message box a field draws, on its own. An error is announced as an alert, the others politely.",
  examples: [
    {
      id: "summary",
      title: "Error summary",
      description:
        "variant detached beside a form's button, drawn once a submit is blocked.",
      file: "FieldStatusSummary",
    },
    {
      id: "types",
      title: "Types",
      description: "A detached message carries its own icon.",
      file: "FieldStatusTypes",
    },
  ],
};
