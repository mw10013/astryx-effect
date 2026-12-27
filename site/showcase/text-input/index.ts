import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "TextInput",
  description:
    "A labelled one-line text field whose value lives in your model.",
  examples: [
    {
      id: "name",
      title: "Controlled",
      description:
        "Every edit updates the model; clearing the field marks it invalid and shows the error.",
      file: "TextInputName",
    },
    {
      id: "sizes",
      title: "Sizes",
      description: "Small, medium and large.",
      file: "TextInputSizes",
    },
    {
      id: "status",
      title: "Status",
      description:
        "An error, a success and a detached warning, each following the value as you type.",
      file: "TextInputStatus",
    },
    {
      id: "states",
      title: "Placeholder, read-only and disabled",
      file: "TextInputStates",
    },
  ],
};
