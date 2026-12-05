import type { Showcase } from "#site/showcase.ts";

import { SelectorPlaceholder } from "./examples/SelectorPlaceholder.ts";
import selectorPlaceholderCode from "./examples/SelectorPlaceholder.ts?raw";
import { SelectorSizes } from "./examples/SelectorSizes.ts";
import selectorSizesCode from "./examples/SelectorSizes.ts?raw";
import { SelectorStates } from "./examples/SelectorStates.ts";
import selectorStatesCode from "./examples/SelectorStates.ts?raw";
import { SelectorTheme } from "./examples/SelectorTheme.ts";
import selectorThemeCode from "./examples/SelectorTheme.ts?raw";

export const showcase: Showcase = {
  slug: "selector",
  name: "Selector",
  description:
    "A labelled select that opens a list of options and sends the one picked.",
  examples: [
    {
      id: "theme",
      title: "Pick",
      description:
        "Picking an option, by click, arrow keys or typing its name, updates the model.",
      code: selectorThemeCode,
      render: (h) => SelectorTheme(h, {}),
    },
    {
      id: "placeholder",
      title: "Placeholder and disabled option",
      description:
        "With no value the trigger shows the placeholder; a disabled option cannot be picked.",
      code: selectorPlaceholderCode,
      render: (h) => SelectorPlaceholder(h, {}),
    },
    {
      id: "sizes",
      title: "Sizes",
      description: "Small, medium and large.",
      code: selectorSizesCode,
      render: (h) => SelectorSizes(h, {}),
    },
    {
      id: "states",
      title: "Read-only and disabled",
      code: selectorStatesCode,
      render: (h) => SelectorStates(h, {}),
    },
  ],
};
