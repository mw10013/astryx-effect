import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "VStack",
  description: "A Stack in a column, aligned with hAlign and vAlign.",
  examples: [
    {
      id: "section",
      title: "Section",
      description:
        "A heading and its supporting line tight together, then an action further down.",
      file: "VStackSection",
    },
    {
      id: "alignment",
      title: "Alignment",
      description:
        "hAlign places items across the column; stretch fills its width.",
      file: "VStackAlignment",
    },
  ],
};
