import type { Showcase } from "#site/showcase.ts";

import { DateTimeInputMeeting } from "./examples/DateTimeInputMeeting.ts";
import dateTimeInputMeetingCode from "./examples/DateTimeInputMeeting.ts?raw";
import { DateTimeInputStates } from "./examples/DateTimeInputStates.ts";
import dateTimeInputStatesCode from "./examples/DateTimeInputStates.ts?raw";

export const showcase: Showcase = {
  slug: "date-time-input",
  name: "DateTimeInput",
  description:
    "A labelled date and time field whose value lives in your model: pick or type the day, and type the time. Your app joins the two.",
  examples: [
    {
      id: "meeting",
      title: "Controlled, joined by the app",
      description:
        "The field hands over a day and a time, and the app's update joins them into one start. The app also checks the time against 8 AM to 6 PM, and shows its own error.",
      code: dateTimeInputMeetingCode,
      render: (h) => DateTimeInputMeeting(h, {}),
    },
    {
      id: "states",
      title: "Sizes, 24-hour, status, loading, disabled and read-only",
      description:
        "A small 24-hour field with a warning, a spinner while saving, a disabled field, and a read-only one; the boxes wrap when the row is narrow.",
      code: dateTimeInputStatesCode,
      render: (h) => DateTimeInputStates(h, {}),
    },
  ],
};
