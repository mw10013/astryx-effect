import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "DateInput",
  description:
    "A labelled date field whose value lives in your model: type a date, or pick one from the calendar in its popover.",
  examples: [
    {
      id: "trip",
      title: "Controlled",
      description:
        "Press ArrowDown to open the calendar. Click or tab into the input to type a date, then press Enter. Days before today are unavailable.",
      file: "DateInputTrip",
    },
    {
      id: "states",
      title: "Sizes, months, status, loading, read-only and disabled",
      description:
        "Two months in the popover, weekends refused, a spinner while saving, a read-only field, and a disabled one.",
      file: "DateInputStates",
    },
  ],
};
