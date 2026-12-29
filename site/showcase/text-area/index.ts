import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "TextArea",
  description:
    "A labelled multi-line text field whose value lives in your model.",
  examples: [
    {
      id: "prompt",
      title: "Controlled",
      description:
        "startIcon marks the beginning of the prompt. maxLength counts characters and warns when you go over. Use htmlMaxLength to stop entry at a native UTF-16 limit.",
      file: "TextAreaPrompt",
    },
    {
      id: "status",
      title: "Validation",
      description:
        "The field shows an error until the text is long enough, then a success.",
      file: "TextAreaStatus",
    },
    {
      id: "sizes",
      title: "Sizes",
      description: "Small, medium and large.",
      file: "TextAreaSizes",
    },
    {
      id: "states",
      title: "Read-only and disabled",
      file: "TextAreaStates",
    },
  ],
};
