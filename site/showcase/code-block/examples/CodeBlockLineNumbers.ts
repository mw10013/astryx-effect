import { CodeBlock } from "astryx-effect/CodeBlock.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

const CODE = `export const double = (n: number) => n * 2;
export const triple = (n: number) => n * 3;
export const square = (n: number) => n * n;`;

export const CodeBlockLineNumbers = Html.component({
  name: "CodeBlockLineNumbers",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    CodeBlock(h, {
      code: CODE,
      language: "typescript",
      hasLineNumbers: true,
      startLineNumber: 41,
      highlightLines: [42],
      hasCopyButton: false,
    }),
});
