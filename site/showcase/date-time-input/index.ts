import type { Showcase } from "#site/showcase.ts";

import { DateTimeInputForm } from "./examples/DateTimeInputForm.ts";
import dateTimeInputFormCode from "./examples/DateTimeInputForm.ts?raw";
import { DateTimeInputMeeting } from "./examples/DateTimeInputMeeting.ts";
import dateTimeInputMeetingCode from "./examples/DateTimeInputMeeting.ts?raw";
import { DateTimeInputStates } from "./examples/DateTimeInputStates.ts";
import dateTimeInputStatesCode from "./examples/DateTimeInputStates.ts?raw";

export const showcase: Showcase = {
  slug: "date-time-input",
  name: "DateTimeInput",
  description:
    "A labelled date and time field whose value lives in your model: pick or type the day, then type or step the time.",
  examples: [
    {
      id: "meeting",
      title: "Controlled, within a window",
      description:
        "Days from today to the end of next month; on the last day, times end at 5 PM. ArrowUp and ArrowDown move the time by 15 minutes.",
      code: dateTimeInputMeetingCode,
      render: (h) => DateTimeInputMeeting(h, {}),
    },
    {
      id: "form",
      title: "A form that holds its submit",
      description:
        "Type text the field refuses, such as soon, or empty the day and type a time. The field still shows it, but your model doesn't have it, so `onEntryErrorChange` tells the form, which saves nothing until it is fixed.",
      code: dateTimeInputFormCode,
      render: (h) => DateTimeInputForm(h, {}),
    },
    {
      id: "states",
      title: "Sizes, 24-hour, status, loading and disabled",
      description:
        "A small 24-hour field with a warning, a spinner while saving, and a disabled field; the boxes wrap when the row is narrow.",
      code: dateTimeInputStatesCode,
      render: (h) => DateTimeInputStates(h, {}),
    },
  ],
};
