import { Button } from "astryx-effect/Button.ts";
import { Markdown } from "astryx-effect/Markdown.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schedule from "effect/Schedule";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Html from "effect/ui/html/Html";
import * as Subscription from "effect/ui/Subscription";
import * as UiSchema from "effect/ui/UiSchema";

const ANSWER = `### Undo in three steps

Every edit is a **command** with an inverse, so undo runs the inverse and puts
the command on the _redo_ stack:

1. Pop the last command.
2. Run its \`inverse()\`.
3. Push it to redo.

\`\`\`ts
const undo = () => redo.push(done.pop().inverse());
\`\`\`

A new edit clears the redo stack.`;

const CHUNKS = ANSWER.match(/[\s\S]{1,40}/gu) ?? [];

const Message = UiSchema.TaggedEnum({
  PressedReplay: {},
  ReceivedChunk: { chunk: Schema.String },
  Finished: {},
});

export const MarkdownStreaming = Html.component({
  name: "MarkdownStreaming",
  model: Schema.Struct({ answer: Schema.String, isStreaming: Schema.Boolean }),
  message: Message,
  restore: false,
}).make({
  init: () => ({ answer: ANSWER, isStreaming: false }),
  update: {
    PressedReplay: ($) => $.evolve({ answer: "", isStreaming: true }),
    ReceivedChunk: ($, { chunk }) =>
      $.evolve({ answer: $.model.answer + chunk }),
    Finished: ($) => $.evolve({ isStreaming: false }),
  },
  subscriptions: ({ model }) => [
    model.isStreaming &&
      Subscription.make(
        "answer",
        Stream.fromIterable(CHUNKS).pipe(
          Stream.schedule(Schedule.spaced("120 millis")),
          Stream.map((chunk) => Message.ReceivedChunk({ chunk })),
          Stream.concat(Stream.succeed(Message.Finished())),
        ),
      ),
  ],
  view: (h, { answer, isStreaming }) =>
    VStack(h, { gap: 4, width: "100%", maxWidth: 560 }).children(
      Button(h, {
        label: "Replay",
        props: { disabled: isStreaming },
        onPress: Message.PressedReplay(),
      }),
      Markdown(h, {
        key: "answer",
        children: answer,
        isStreaming,
      }),
    ),
});
