import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "Collapsible",
  description:
    "A trigger row that shows and hides a panel beneath it, with the open state held in your model.",
  examples: [
    {
      id: "toggle",
      title: "Toggle",
      description:
        "The model holds open and stores what the kit's Toggled event reports.",
      file: "CollapsibleToggle",
    },
    {
      id: "chevron-start",
      title: "Chevron at the start",
      description:
        "A list of folders, each open on its own, with the chevron before the label.",
      file: "CollapsibleChevronStart",
    },
    {
      id: "disabled",
      title: "Disabled",
      description:
        "A disabled trigger is natively disabled and leaves the tab order.",
      file: "CollapsibleDisabled",
    },
  ],
};
