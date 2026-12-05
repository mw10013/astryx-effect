import type { Showcase } from "#site/showcase.ts";

import { TooltipDelay } from "./examples/TooltipDelay.ts";
import tooltipDelayCode from "./examples/TooltipDelay.ts?raw";
import { TooltipIconButtons } from "./examples/TooltipIconButtons.ts";
import tooltipIconButtonsCode from "./examples/TooltipIconButtons.ts?raw";
import { TooltipSides } from "./examples/TooltipSides.ts";
import tooltipSidesCode from "./examples/TooltipSides.ts?raw";

export const showcase: Showcase = {
  slug: "tooltip",
  name: "Tooltip",
  description:
    "A short text hint that shows on hover or keyboard focus of its trigger, such as the name of an icon-only button.",
  examples: [
    {
      id: "icon-buttons",
      title: "Icon buttons",
      description:
        "Each tooltip names its icon-only button; it holds its own open state, so two under one parent each take a key.",
      code: tooltipIconButtonsCode,
      render: (h) => TooltipIconButtons(h, {}),
    },
    {
      id: "sides",
      title: "Sides",
      description: "The kit's side places it around the trigger.",
      code: tooltipSidesCode,
      render: (h) => TooltipSides(h, {}),
    },
    {
      id: "delay",
      title: "Delay",
      description:
        "Hover waits 600 ms by default; keyboard focus opens it at once either way.",
      code: tooltipDelayCode,
      render: (h) => TooltipDelay(h, {}),
    },
  ],
};
