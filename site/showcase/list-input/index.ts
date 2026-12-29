import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "ListInput",
  description:
    "A field for a list of records, such as guests or links, that the user adds to, edits in place, orders and removes from. Your model holds the records.",
  examples: [
    {
      id: "guests",
      title: "Records with several fields",
      description:
        "Each column draws one field of a guest. Add takes you to the new guest's name, and a guest's handle and Remove button show on hover, on focus and to a finger. Rows stack where they don't fit.",
      file: "ListInputGuests",
    },
    {
      id: "links",
      title: "A limit, and handles that stay",
      description:
        "maxItems stops Add at four links. handlePlacement puts the handles first, and handleRevealBehavior keeps them in sight.",
      file: "ListInputLinks",
    },
  ],
};
