import type { Showcase } from "#site/showcase.ts";

import { TextInputName } from "./examples/TextInputName.ts";
import textInputNameCode from "./examples/TextInputName.ts?raw";
import { TextInputSizes } from "./examples/TextInputSizes.ts";
import textInputSizesCode from "./examples/TextInputSizes.ts?raw";
import { TextInputStates } from "./examples/TextInputStates.ts";
import textInputStatesCode from "./examples/TextInputStates.ts?raw";
import { TextInputStatus } from "./examples/TextInputStatus.ts";
import textInputStatusCode from "./examples/TextInputStatus.ts?raw";

export const showcase: Showcase = {
  slug: "text-input",
  name: "TextInput",
  description:
    "A labelled one-line text field whose value lives in your model.",
  examples: [
    {
      id: "name",
      title: "Controlled",
      description:
        "Every edit updates the model; clearing the field marks it invalid and shows the error.",
      code: textInputNameCode,
      render: (h) => TextInputName(h, {}),
    },
    {
      id: "sizes",
      title: "Sizes",
      description: "Small, medium and large.",
      code: textInputSizesCode,
      render: (h) => TextInputSizes(h, {}),
    },
    {
      id: "status",
      title: "Status",
      description:
        "An error, a success and a detached warning, each following the value as you type.",
      code: textInputStatusCode,
      render: (h) => TextInputStatus(h, {}),
    },
    {
      id: "states",
      title: "Placeholder, read-only and disabled",
      code: textInputStatesCode,
      render: (h) => TextInputStates(h, {}),
    },
  ],
};
