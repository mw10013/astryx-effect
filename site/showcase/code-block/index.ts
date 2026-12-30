import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "CodeBlock",
  description:
    "Read-only code with syntax highlighting, an optional header, line numbers and Copy.",
  examples: [
    {
      id: "collapse",
      title: "Collapsible block",
      file: "CodeBlockCollapse",
    },
    {
      id: "copy",
      title: "Title and Copy",
      description:
        "Copy sends a message; the model runs CopyCode and stores the status it streams.",
      file: "CodeBlockCopy",
    },
    {
      id: "line-numbers",
      title: "Line numbers and highlights",
      description:
        "The gutter starts at startLineNumber, and highlightLines uses its numbering.",
      file: "CodeBlockLineNumbers",
    },
    {
      id: "diff",
      title: "Diff",
      description:
        "isDiff tints added and removed lines and keeps the language's highlighting.",
      file: "CodeBlockDiff",
    },
    {
      id: "languages",
      title: "Languages, sizes and containers",
      description:
        "Astryx's built-in grammars, the sm size, and a section container that blends into its surface.",
      file: "CodeBlockLanguages",
    },
  ],
};
