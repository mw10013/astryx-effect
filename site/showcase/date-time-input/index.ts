import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "DateTimeInput",
  description:
    "A labelled date and time field whose value lives in your model: pick or type the day, and type the time. Your app joins the two.",
  examples: [
    {
      id: "meeting",
      title: "Controlled, joined by the app",
      description:
        "The field hands over a day and a time, and the app's update joins them into one start. The app also checks the time against 8 AM to 6 PM, and shows its own error.",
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
