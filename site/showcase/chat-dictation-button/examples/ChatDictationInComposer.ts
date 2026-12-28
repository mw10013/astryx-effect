import {
  ChatComposer,
  ChatDraft,
  emptyDraft,
  WriteToChatComposer,
} from "astryx-effect/ChatComposer.ts";
import {
  ChatDictationButton,
  ChatWords,
} from "astryx-effect/ChatDictationButton.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const Message = UiSchema.TaggedEnum({
  Edited: { draft: ChatDraft, revision: Schema.Number },
  Submitted: { text: Schema.String },
  Started: {},
  Dictated: { words: ChatWords },
  Failed: { message: Schema.String },
});

const composer = Html.ref("ChatDictationInComposer.composer", "div");

export const ChatDictationInComposer = Html.component({
  name: "ChatDictationInComposer",
  model: Schema.Struct({
    draft: ChatDraft,
    revision: Schema.Number,
    sent: Schema.String,
    problem: Schema.UndefinedOr(Schema.String),
  }),
  message: Message,
  restore: false,
}).make({
  init: () => ({
    draft: emptyDraft,
    revision: 0,
    sent: "",
    problem: undefined,
  }),
  update: {
    Edited: ($, { draft, revision }) => $.evolve({ draft, revision }),
    Submitted: ($, { text }) => $.evolve({ draft: emptyDraft, sent: text }),
    Started: ($) => $.evolve({ problem: undefined }),
    Dictated: ($, { words }) =>
      $.run(WriteToChatComposer.make({ ref: composer, words })),
    Failed: ($, { message }) => $.evolve({ problem: message }),
  },
  view: (h, model) =>
    VStack(h, { gap: 3, width: "100%", maxWidth: 560 }).children(
      ChatComposer(h, {
        key: "composer",
        editorRef: composer,
        label: "Message to store 14",
        placeholder: "Write or say a message to store 14",
        props: { draft: model.draft, revision: model.revision },
        status:
          model.problem === undefined
            ? undefined
            : { type: "error", message: model.problem },
        onEmit: {
          Edited: ({ draft, revision }) => Message.Edited({ draft, revision }),
          Submitted: ({ text }) => Message.Submitted({ text }),
          Stopped: () => undefined,
          AddedFiles: () => undefined,
          RejectedFiles: () => undefined,
          PastedText: () => undefined,
          Queried: () => undefined,
          AcceptedSuggestion: () => undefined,
        },
        sendActions: ChatDictationButton(h, {
          key: "dictation",
          isHiddenWhenUnsupported: false,
          onEmit: {
            Started: () => Message.Started(),
            Dictated: ({ words }) => Message.Dictated({ words }),
            ChangedSpeaking: () => undefined,
            Failed: ({ message }) => Message.Failed({ message }),
            Ended: () => undefined,
          },
        }),
      }),
      model.sent !== "" &&
        Text(h, { type: "supporting" }).children(`Sent: ${model.sent}`),
    ),
});
