import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "HStack",
  description: "A Stack in a row, aligned with hAlign and vAlign.",
  examples: [
    {
      id: "toolbar",
      title: "Toolbar",
      description:
        "A title and actions pushed apart with hAlign between, each group its own HStack.",
      file: "HStackToolbar",
    },
    {
      id: "alignment",
      title: "Alignment",
      description: "hAlign places items along the row.",
      file: "HStackAlignment",
    },
    {
      id: "wrap",
      title: "Wrap",
      description: "With wrap, items that do not fit move to the next line.",
      file: "HStackWrap",
    },
  ],
};
