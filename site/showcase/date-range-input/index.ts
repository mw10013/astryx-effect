import type { Showcase } from "#site/showcase.ts";

import { DateRangeInputStates } from "./examples/DateRangeInputStates.ts";
import dateRangeInputStatesCode from "./examples/DateRangeInputStates.ts?raw";
import { DateRangeInputStay } from "./examples/DateRangeInputStay.ts";
import dateRangeInputStayCode from "./examples/DateRangeInputStay.ts?raw";

export const showcase: Showcase = {
  slug: "date-range-input",
  name: "DateRangeInput",
  description:
    "A labelled date range field whose range lives in your model: pick both ends in the two-month calendar of its popover, or a preset beside it.",
  examples: [
    {
      id: "stay",
      title: "Controlled, with presets",
      description:
        "Pick any range from today on, or a preset. The app keeps it, checks it against 2 to 14 days, and shows its own error.",
      code: dateRangeInputStayCode,
      render: (h) => DateRangeInputStay(h, {}),
    },
    {
      id: "states",
      title: "Sizes, one month, status, loading, read-only and disabled",
      description:
        "A small field with one month and weekdays only, a spinner while saving, a read-only field, and a disabled one.",
      code: dateRangeInputStatesCode,
      render: (h) => DateRangeInputStates(h, {}),
    },
  ],
};
