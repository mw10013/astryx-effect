import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "DateTimeInput",
  description:
    "A labelled date and time field whose value lives in your model: pick or type the day, and type or pick a time. Your app joins the two.",
  examples: [
    {
      id: "meeting",
      title: "Controlled, joined by the app",
      description:
        "Open the clock for half-hour options with timeOptionInterval, or type any time. The app joins the day and time and checks that the meeting starts between 8 AM and 6 PM.",
      file: "DateTimeInputMeeting",
    },
    {
      id: "states",
      title: "Sizes, 24-hour, status, loading, disabled and read-only",
      description:
        "A small 24-hour field with a warning, a spinner while saving, a disabled field, and a read-only one; the boxes wrap when the row is narrow.",
      file: "DateTimeInputStates",
    },
  ],
};
