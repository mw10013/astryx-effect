import { CodeDiff } from "astryx-effect/CodeDiff.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const Message = UiSchema.TaggedEnum({
  Picked: { side: Schema.String, line: Schema.Number },
});

export const CodeDiffReview = Html.component({
  name: "CodeDiffReview",
  model: Schema.Struct({ anchor: Schema.String }),
  message: Message,
}).make({
  init: () => ({ anchor: "" }),
  update: ($, { side, line }) =>
    $.evolve({ anchor: `${side}:${String(line)}` }),
  view: (h, { anchor }) =>
    VStack(h, { width: "100%", maxWidth: 760 }).children(
      CodeDiff(h, {
        source: {
          before: "export const retry = {\n  attempts: 3,\n  delayMs: 500,\n};",
          after: "export const retry = {\n  attempts: 4,\n  delayMs: 750,\n};",
          path: "src/workerPolicy.ts",
        },
        viewMode: "split",
        isWrapped: true,
        onLineNumberClick: ({ side, lineNumber }) =>
          Message.Picked({ side, line: lineNumber }),
        renderLineAnnotation: ({ side, lineNumber }) =>
          anchor === `${side}:${String(lineNumber)}`
            ? h.p.children(
                side === "old"
                  ? "Confirm the previous retry limit."
                  : "Check the delay against the queue timeout.",
              )
            : null,
      }),
    ),
});
