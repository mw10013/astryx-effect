import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "TransferList",
  description:
    "Two lists of the same options, one selected and one available, with a button in each row that moves it across. Your model holds the selected values.",
  examples: [
    {
      id: "columns",
      title: "Choose and order columns",
      description:
        "The search covers both sides. Drag a selected column, or press its handle and use the arrow keys, to put it in order. Name can't be moved, and its button says why.",
      file: "TransferListColumns",
    },
    {
      id: "people",
      title: "Rows of your own",
      description:
        "renderOption draws a row's content, and the empty texts say what an empty side means.",
      file: "TransferListPeople",
    },
  ],
};
