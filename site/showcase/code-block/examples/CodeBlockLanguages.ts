import { CodeBlock } from "astryx-effect/CodeBlock.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

export const CodeBlockLanguages = Html.component({
  name: "CodeBlockLanguages",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    VStack(h, { gap: 3, width: "100%", maxWidth: 520 }).children(
      CodeBlock(h, {
        code: '{\n  "name": "astryx-effect",\n  "private": true\n}',
        language: "json",
        size: "sm",
        width: "100%",
      }),
      CodeBlock(h, {
        code: 'for f in *.ts; do\n  echo "$f"\ndone',
        language: "bash",
        size: "sm",
        width: "100%",
        container: "section",
      }),
    ),
});
