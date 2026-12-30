import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "Calendar",
  description:
    "A month grid for one date or a range, whose value and month live in your model.",
  examples: [
    {
      id: "single",
      title: "Controlled",
      description:
        "Click a day, or move with the arrow keys, Home, End and Page Up or Down, and press Enter.",
      file: "CalendarSingle",
    },
    {
      id: "range",
      title: "Range",
      description:
        "Two months from today on; two presses pick any range. The app keeps it, checks it against 14 days, and shows its own error.",
      file: "CalendarRange",
    },
    {
      id: "options",
      title: "Week numbers, Monday first, weekdays only",
      description:
        "Each month gets only its own rows and days, and weekends can't be picked.",
      file: "CalendarOptions",
    },
    {
      id: "locales",
      title: "French and Arabic",
      description:
        "The date picker uses French formatting and labels. In the Arabic calendar, Left moves to the next day.",
      file: "CalendarLocales",
    },
    {
      id: "persian",
      title: "Persian calendar",
      description:
        'With props.calendar set to "persian", the grid shows Persian months and the app still receives UTC dates.',
      file: "CalendarPersian",
    },
  ],
};
