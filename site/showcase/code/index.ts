import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "Code",
  description:
    "Code inside a line of text, in the monospace font on a muted fill. CodeBlock draws a block of code.",
  examples: [
    {
      id: "in-text",
      title: "In a sentence",
      description:
        "Chain the code as children. A long command breaks across lines, so it never widens its paragraph.",
      file: "CodeInText",
    },
    {
      id: "sizes",
      title: "In larger and smaller text",
      description:
        "size inherit takes the size of the text around it, such as a heading's.",
      file: "CodeSizes",
    },
  ],
};
