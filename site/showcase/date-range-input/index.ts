import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "DateRangeInput",
  description:
    "A labelled date range field whose range lives in your model: pick both ends in the two-month calendar of its popover, or a preset beside it.",
  examples: [
    {
      id: "stay",
      title: "Controlled, with presets",
      description:
        "Pick any range from today on, or a preset. The app keeps it, checks it against 2 to 14 days, and shows its own error.",
      file: "DateRangeInputStay",
    },
    {
      id: "states",
      title: "Sizes, one month, status, loading, read-only and disabled",
      description:
        "Sprint and Persian dates show the same UTC range in two calendars. Sprint accepts weekdays only. The other fields show saving, read-only and disabled states.",
      file: "DateRangeInputStates",
    },
  ],
};
