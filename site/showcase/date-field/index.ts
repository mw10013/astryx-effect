import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "DateField",
  description:
    "A date you type, with no calendar, for one you know by heart such as a birth date. Use DateInput for a date to choose.",
  examples: [
    {
      id: "birth-date",
      title: "Birth date",
      description:
        "Type a date, then press Enter or leave the field. The app keeps it and shows its own error for a date in the future.",
      file: "DateFieldBirthDate",
    },
    {
      id: "states",
      title: "Sizes, status, read-only and disabled",
      file: "DateFieldStates",
    },
  ],
};
