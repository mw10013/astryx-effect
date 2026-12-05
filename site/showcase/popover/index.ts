import type { Showcase } from "#site/showcase.ts";

import { PopoverBasic } from "./examples/PopoverBasic.ts";
import popoverBasicCode from "./examples/PopoverBasic.ts?raw";
import { PopoverContent } from "./examples/PopoverContent.ts";
import popoverContentCode from "./examples/PopoverContent.ts?raw";
import { PopoverSides } from "./examples/PopoverSides.ts";
import popoverSidesCode from "./examples/PopoverSides.ts?raw";

export const showcase: Showcase = {
  slug: "popover",
  name: "Popover",
  description:
    "A click-triggered overlay anchored to its trigger, for secondary actions or details that do not need a dialog.",
  examples: [
    {
      id: "basic",
      title: "Basic",
      description:
        "A press, Enter or Space opens it below the trigger; Escape or a press outside closes it and focus returns to the trigger.",
      code: popoverBasicCode,
      render: (h) => PopoverBasic(h, {}),
    },
    {
      id: "content",
      title: "Interactive content",
      description:
        "A wider, padded popover whose button sends a message that closes it.",
      code: popoverContentCode,
      render: (h) => PopoverContent(h, {}),
    },
    {
      id: "sides",
      title: "Sides",
      description:
        "The kit's side and align place it; the model holds which one is open.",
      code: popoverSidesCode,
      render: (h) => PopoverSides(h, {}),
    },
  ],
};
