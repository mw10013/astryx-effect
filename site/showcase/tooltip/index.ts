import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "Tooltip",
  description:
    "A short text hint that shows on hover or keyboard focus of its trigger, such as the name of an icon-only button.",
  examples: [
    {
      id: "icon-buttons",
      title: "Icon buttons",
      description:
        "Each tooltip names its icon-only button; it holds its own open state, so two under one parent each take a key.",
      file: "TooltipIconButtons",
    },
    {
      id: "sides",
      title: "Sides",
      description: "The kit's side places it around the trigger.",
      file: "TooltipSides",
    },
    {
      id: "delay",
      title: "Delay",
      description:
        "Hover waits 600 ms by default; keyboard focus opens it at once either way.",
      file: "TooltipDelay",
    },
  ],
};
