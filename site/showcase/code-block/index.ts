import type { Showcase } from "#site/showcase.ts";

import { CodeBlockCopy } from "./examples/CodeBlockCopy.ts";
import codeBlockCopyCode from "./examples/CodeBlockCopy.ts?raw";
import { CodeBlockDiff } from "./examples/CodeBlockDiff.ts";
import codeBlockDiffCode from "./examples/CodeBlockDiff.ts?raw";
import { CodeBlockLanguages } from "./examples/CodeBlockLanguages.ts";
import codeBlockLanguagesCode from "./examples/CodeBlockLanguages.ts?raw";
import { CodeBlockLineNumbers } from "./examples/CodeBlockLineNumbers.ts";
import codeBlockLineNumbersCode from "./examples/CodeBlockLineNumbers.ts?raw";

export const showcase: Showcase = {
  slug: "code-block",
  name: "CodeBlock",
  description:
    "Read-only code with syntax highlighting, an optional header, line numbers and Copy.",
  examples: [
    {
      id: "copy",
      title: "Title and Copy",
      description:
        "Copy sends a message; the model runs CopyCode and stores the status it streams.",
      code: codeBlockCopyCode,
      render: (h) => CodeBlockCopy(h, {}),
    },
    {
      id: "line-numbers",
      title: "Line numbers and highlights",
      description:
        "The gutter starts at startLineNumber, and highlightLines uses its numbering.",
      code: codeBlockLineNumbersCode,
      render: (h) => CodeBlockLineNumbers(h, {}),
    },
    {
      id: "diff",
      title: "Diff",
      description:
        "isDiff tints added and removed lines and keeps the language's highlighting.",
      code: codeBlockDiffCode,
      render: (h) => CodeBlockDiff(h, {}),
    },
    {
      id: "languages",
      title: "Languages, sizes and containers",
      description:
        "Astryx's built-in grammars, the sm size, and a section container that blends into its surface.",
      code: codeBlockLanguagesCode,
      render: (h) => CodeBlockLanguages(h, {}),
    },
  ],
};
