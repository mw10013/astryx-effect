import type { Showcase } from "#site/showcase.ts";

import { CalendarOptions } from "./examples/CalendarOptions.ts";
import calendarOptionsCode from "./examples/CalendarOptions.ts?raw";
import { CalendarRange } from "./examples/CalendarRange.ts";
import calendarRangeCode from "./examples/CalendarRange.ts?raw";
import { CalendarSingle } from "./examples/CalendarSingle.ts";
import calendarSingleCode from "./examples/CalendarSingle.ts?raw";

export const showcase: Showcase = {
  slug: "calendar",
  name: "Calendar",
  description:
    "A month grid for one date or a range, whose value and month live in your model.",
  examples: [
    {
      id: "single",
      title: "Controlled",
      description:
        "Click a day, or move with the arrow keys, Home, End and Page Up or Down, and press Enter.",
      code: calendarSingleCode,
      render: (h) => CalendarSingle(h, {}),
    },
    {
      id: "range",
      title: "Range",
      description:
        "Two months from today on; the first press starts the range, and days more than two weeks away dim until the second.",
      code: calendarRangeCode,
      render: (h) => CalendarRange(h, {}),
    },
    {
      id: "options",
      title: "Week numbers, Monday first, weekdays only",
      description:
        "Each month gets only its own rows and days, and weekends can't be picked.",
      code: calendarOptionsCode,
      render: (h) => CalendarOptions(h, {}),
    },
  ],
};
