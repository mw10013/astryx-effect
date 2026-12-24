import type { Showcase } from "#site/showcase.ts";

import { ToggleButtonFormat } from "./examples/ToggleButtonFormat.ts";
import toggleButtonFormatCode from "./examples/ToggleButtonFormat.ts?raw";
import { ToggleButtonLabels } from "./examples/ToggleButtonLabels.ts";
import toggleButtonLabelsCode from "./examples/ToggleButtonLabels.ts?raw";
import { ToggleButtonStates } from "./examples/ToggleButtonStates.ts";
import toggleButtonStatesCode from "./examples/ToggleButtonStates.ts?raw";

export const showcase: Showcase = {
  slug: "toggle-button",
  name: "ToggleButton",
  description:
    "A button that stays pressed until clicked again, its value in your model.",
  examples: [
    {
      id: "format",
      title: "Icon-only toggles",
      description:
        "Each toggle stores its own value; the line below lists the ones pressed.",
      code: toggleButtonFormatCode,
      render: (h) => ToggleButtonFormat(h, {}),
    },
    {
      id: "labels",
      title: "Sizes, pressed icons and elevation",
      description:
        "A pressed toggle swaps to its pressed icon and sets its label semibold.",
      code: toggleButtonLabelsCode,
      render: (h) => ToggleButtonLabels(h, {}),
    },
    {
      id: "states",
      title: "Loading and disabled",
      description:
        "`isLoading` is only a look, so the app ignores the toggle while it saves.",
      code: toggleButtonStatesCode,
      render: (h) => ToggleButtonStates(h, {}),
    },
  ],
};
