import type { Showcase } from "#site/showcase.ts";

import { TextAreaPrompt } from "./examples/TextAreaPrompt.ts";
import textAreaPromptCode from "./examples/TextAreaPrompt.ts?raw";
import { TextAreaSizes } from "./examples/TextAreaSizes.ts";
import textAreaSizesCode from "./examples/TextAreaSizes.ts?raw";
import { TextAreaStates } from "./examples/TextAreaStates.ts";
import textAreaStatesCode from "./examples/TextAreaStates.ts?raw";
import { TextAreaStatus } from "./examples/TextAreaStatus.ts";
import textAreaStatusCode from "./examples/TextAreaStatus.ts?raw";

export const showcase: Showcase = {
  slug: "text-area",
  name: "TextArea",
  description:
    "A labelled multi-line text field whose value lives in your model.",
  examples: [
    {
      id: "prompt",
      title: "Controlled",
      description:
        "Every edit updates the model, and the description counts its characters against the limit.",
      code: textAreaPromptCode,
      render: (h) => TextAreaPrompt(h, {}),
    },
    {
      id: "status",
      title: "Validation",
      description:
        "The field shows an error until the text is long enough, then a success.",
      code: textAreaStatusCode,
      render: (h) => TextAreaStatus(h, {}),
    },
    {
      id: "sizes",
      title: "Sizes",
      description: "Small, medium and large.",
      code: textAreaSizesCode,
      render: (h) => TextAreaSizes(h, {}),
    },
    {
      id: "states",
      title: "Read-only and disabled",
      code: textAreaStatesCode,
      render: (h) => TextAreaStates(h, {}),
    },
  ],
};
