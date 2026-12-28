import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "Markdown",
  description:
    "A Markdown source drawn in the theme, with streaming, citations and custom parts.",
  examples: [
    {
      id: "readme",
      title: "A README",
      description:
        "headingLevelStart puts the headings under the page's own, and contentAlign centers the column.",
      file: "MarkdownReadme",
    },
    {
      id: "streaming",
      title: "Streaming",
      description:
        "While isStreaming, bursts of source are revealed at a steady pace and new words fade in.",
      file: "MarkdownStreaming",
    },
    {
      id: "citations",
      title: "Citations",
      description:
        "[id] draws the source of that name, as its title or, with citationStyle, as a number.",
      file: "MarkdownCitations",
    },
    {
      id: "components",
      title: "Custom parts",
      description:
        "components draws a part your way, inlinePlugins what a pattern matches, and islands your own directives.",
      file: "MarkdownComponents",
    },
    {
      id: "inline",
      title: "Compact and inline",
      description:
        "Compact density for a chat or a card, and a line of Markdown in the text around it.",
      file: "MarkdownInline",
    },
  ],
};
