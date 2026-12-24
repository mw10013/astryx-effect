import type { Showcase } from "#site/showcase.ts";

import { TimeInputMeeting } from "./examples/TimeInputMeeting.ts";
import timeInputMeetingCode from "./examples/TimeInputMeeting.ts?raw";
import { TimeInputStates } from "./examples/TimeInputStates.ts";
import timeInputStatesCode from "./examples/TimeInputStates.ts?raw";

export const showcase: Showcase = {
  slug: "time-input",
  name: "TimeInput",
  description:
    "A labelled time field whose value lives in your model: type a time, then press Enter or leave the field.",
  examples: [
    {
      id: "meeting",
      title: "Controlled, with opening hours",
      description:
        "The field commits any time you type. The app keeps it, checks it against 8 AM to 6 PM, and shows its own error.",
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
