import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "VirtualGrid",
  description:
    "A Table of thousands of rows or hundreds of columns, which draws only the cells near the visible ones, under a header that stays at the top.",
  examples: [
    {
      id: "orders",
      title: "Many rows",
      description:
        "10,000 orders. Each column has a width, a heading and a function that draws its cell in a row.",
      file: "VirtualGridOrders",
    },
    {
      id: "days",
      title: "Many rows and columns",
      description:
        "2,000 stores by 365 days, compact, with grid dividers. It scrolls both ways.",
      file: "VirtualGridDays",
    },
  ],
};
