import { CodeBlock } from "astryx-effect/CodeBlock.ts";
import type * as Html from "effect/ui/html/Html";

const DIFF = `@@ -1,3 +1,3 @@
 const start = 0;
-let count = start;
+const count = start + 1;
 export { count };`;

export const CodeBlockDiff = <M>(h: Html.H<M>) =>
  CodeBlock(h, {
    code: DIFF,
    language: "typescript",
    isDiff: true,
    hasCopyButton: false,
  });
