import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "Popover",
  description:
    "A click-triggered overlay anchored to its trigger, for secondary actions or details that do not need a dialog.",
  examples: [
    {
      id: "basic",
      title: "Basic",
      description:
        "A press, Enter or Space opens it below the trigger; Escape or a press outside closes it and focus returns to the trigger.",
      file: "PopoverBasic",
    },
    {
      id: "content",
      title: "Interactive content",
      description:
        "The content function draws the kit's title, which names the popover, its description and its close button. Copy link sends a message that closes it.",
      file: "PopoverContent",
    },
    {
      id: "sides",
      title: "Sides",
      description:
        "The kit's side and align place it; the model holds which one is open.",
      file: "PopoverSides",
    },
  ],
};
