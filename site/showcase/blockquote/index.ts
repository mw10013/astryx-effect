import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "Blockquote",
  description: "Quoted text beside a rule at its start.",
  examples: [
    {
      id: "cite",
      title: "With and without a source",
      description: "cite names the source under the quote.",
      file: "BlockquoteCite",
    },
  ],
};
