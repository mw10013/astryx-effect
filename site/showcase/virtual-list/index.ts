import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "VirtualList",
  description:
    "A List of thousands of rows in a scrolling box, which draws only the rows near the visible ones.",
  examples: [
    {
      id: "people",
      title: "Pressable rows",
      description:
        "5,000 people. Each row takes a ListItem's props, given by its index. Press a row to select it.",
      file: "VirtualListPeople",
    },
    {
      id: "log",
      title: "Rows of different heights",
      description:
        "10,000 events with dividers, some with a description. The list measures its rows. The buttons send a scrollTo.",
      file: "VirtualListLog",
    },
  ],
};
