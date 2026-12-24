import type { Showcase } from "#site/showcase.ts";

import { DateInputStates } from "./examples/DateInputStates.ts";
import dateInputStatesCode from "./examples/DateInputStates.ts?raw";
import { DateInputTrip } from "./examples/DateInputTrip.ts";
import dateInputTripCode from "./examples/DateInputTrip.ts?raw";

export const showcase: Showcase = {
  slug: "date-input",
  name: "DateInput",
  description:
    "A labelled date field whose value lives in your model: type a date, or pick one from the calendar in its popover. A form without the browser's checks holds its submit with `onEntryErrorChange`, as DateTimeInput's form example does.",
  examples: [
    {
      id: "trip",
      title: "Controlled",
      description:
        "Type a date and press Enter, or open the calendar; days before today can't be picked, and clearing the field shows the error.",
      code: dateInputTripCode,
      render: (h) => DateInputTrip(h, {}),
    },
    {
      id: "states",
      title: "Sizes, months, status, loading and disabled",
      description:
        "Two months in the popover, weekends refused, a spinner while saving, and a disabled field.",
      code: dateInputStatesCode,
      render: (h) => DateInputStates(h, {}),
    },
  ],
};
