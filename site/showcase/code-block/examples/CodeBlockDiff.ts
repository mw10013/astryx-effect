import { CodeBlock } from "astryx-effect/CodeBlock.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

const DIFF = `@@ -1,3 +1,3 @@
 const start = 0;
-let count = start;
+const count = start + 1;
 export { count };`;

export const CodeBlockDiff = Html.component({
  name: "CodeBlockDiff",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    CodeBlock(h, {
      code: DIFF,
      language: "typescript",
      isDiff: true,
      hasCopyButton: false,
    }),
});
