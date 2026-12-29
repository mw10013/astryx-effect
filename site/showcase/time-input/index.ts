import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "TimeInput",
  description:
    "A labelled time field whose value lives in your model: type a time, then press Enter or leave the field.",
  examples: [
    {
      id: "meeting",
      title: "Controlled, with opening hours",
      description:
        "hasAutoFocus requests focus when the field appears. The app checks the committed time against its opening hours, 8 AM to 6 PM.",
      file: "TimeInputMeeting",
    },
    {
      id: "states",
      title: "Sizes, 24-hour, seconds, status, loading and disabled",
      description:
        "A 24-hour field with seconds, a spinner while saving, and a disabled field.",
      file: "TimeInputStates",
    },
  ],
};
