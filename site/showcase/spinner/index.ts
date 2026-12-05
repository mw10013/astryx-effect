import type { Showcase } from "#site/showcase.ts";

import { SpinnerLabel } from "./examples/SpinnerLabel.ts";
import spinnerLabelCode from "./examples/SpinnerLabel.ts?raw";
import { SpinnerShades } from "./examples/SpinnerShades.ts";
import spinnerShadesCode from "./examples/SpinnerShades.ts?raw";
import { SpinnerSizes } from "./examples/SpinnerSizes.ts";
import spinnerSizesCode from "./examples/SpinnerSizes.ts?raw";

export const showcase: Showcase = {
  slug: "spinner",
  name: "Spinner",
  description: "An animated loading indicator, announced as a progress bar.",
  examples: [
    {
      id: "label",
      title: "Label",
      description: "A label is drawn below the ring and names it.",
      code: spinnerLabelCode,
      render: (h) => SpinnerLabel(h, {}),
    },
    {
      id: "sizes",
      title: "Sizes",
      description: "Small, medium, large and extra large.",
      code: spinnerSizesCode,
      render: (h) => SpinnerSizes(h, {}),
    },
    {
      id: "shades",
      title: "Shades",
      description:
        "The accent default, subtle, and inherit, which takes the color of the text around it.",
      code: spinnerShadesCode,
      render: (h) => SpinnerShades(h, {}),
    },
  ],
};
