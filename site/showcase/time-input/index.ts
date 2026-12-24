import type { Showcase } from "#site/showcase.ts";

import { TimeInputMeeting } from "./examples/TimeInputMeeting.ts";
import timeInputMeetingCode from "./examples/TimeInputMeeting.ts?raw";
import { TimeInputStates } from "./examples/TimeInputStates.ts";
import timeInputStatesCode from "./examples/TimeInputStates.ts?raw";

export const showcase: Showcase = {
  slug: "time-input",
  name: "TimeInput",
  description:
    "A labelled time field whose value lives in your model: type a time, or step it with the arrow keys. A form without the browser's checks holds its submit with `onEntryErrorChange`, as DateTimeInput's form example does.",
  examples: [
    {
      id: "meeting",
      title: "Controlled, in office hours",
      description:
        "Type a time and press Enter, or press ArrowUp and ArrowDown to move by 15 minutes; times outside 8 AM to 6 PM are refused.",
      code: timeInputMeetingCode,
      render: (h) => TimeInputMeeting(h, {}),
    },
    {
      id: "states",
      title: "Sizes, 24-hour, seconds, status, loading and disabled",
      description:
        "A 24-hour field with seconds, a spinner while saving, and a disabled field.",
      code: timeInputStatesCode,
      render: (h) => TimeInputStates(h, {}),
    },
  ],
};
