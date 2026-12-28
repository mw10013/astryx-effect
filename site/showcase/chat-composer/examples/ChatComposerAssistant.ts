import {
  ChatComposer,
  ChatDraft,
  type ChatSuggestion,
  ChatSuggestions,
  ChatToken,
  type ChatTrigger,
  emptyDraft,
  InsertIntoChatComposer,
  tokensOf,
} from "astryx-effect/ChatComposer.ts";
import { ChatComposerDrawer } from "astryx-effect/ChatComposerDrawer.ts";
import { ChatMessage } from "astryx-effect/ChatMessage.ts";
import { ChatMessageBubble } from "astryx-effect/ChatMessageBubble.ts";
import { ChatMessageList } from "astryx-effect/ChatMessageList.ts";
import { ChatTokenizedText } from "astryx-effect/ChatTokenizedText.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { IconButton } from "astryx-effect/IconButton.ts";
import { Token } from "astryx-effect/Token.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as ByteSize from "effect/ByteSize";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Command from "effect/ui/Command";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const TRIGGERS: readonly ChatTrigger[] = [
  { character: "@", hasMultiWordQuery: true, label: "People" },
  { character: "/", label: "Commands" },
];

const person = (name: string, team: string): ChatSuggestion => ({
  id: name,
  label: name,
  group: team,
  insertion: { value: `@${name}`, label: name, variant: "blue" },
});

const PEOPLE = [
  person("Ana Ruiz", "Stores"),
  person("Ben Cho", "Stores"),
  person("Cleo Diaz", "Supply"),
  person("Dev Patel", "Supply"),
  person("Hana Sato", "Finance"),
];

const COMMANDS: readonly ChatSuggestion[] = [
  { id: "compare", label: "Compare two weeks", insertion: "/compare" },
  { id: "forecast", label: "Forecast a store", insertion: "/forecast" },
  { id: "restock", label: "Plan a restock", insertion: "/restock" },
];

const suggest = (character: string, query: string) =>
  (character === "@" ? PEOPLE : COMMANDS).filter(({ id, label }) =>
    `${id} ${label}`.toLowerCase().includes(query.toLowerCase()),
  );

const Sent = Schema.Struct({
  text: Schema.String,
  tokens: Schema.Array(ChatToken),
  files: Schema.Array(Schema.String),
});

const Message = UiSchema.TaggedEnum({
  Edited: { draft: ChatDraft, revision: Schema.Number },
  Submitted: { draft: ChatDraft, text: Schema.String },
  Stopped: {},
  Answered: {},
  Queried: {
    character: Schema.String,
    query: Schema.String,
    id: Schema.Number,
  },
  AddedFiles: { names: Schema.Array(Schema.String) },
  RejectedFiles: { problem: Schema.String },
  RemovedFile: { name: Schema.String },
  PressedMention: {},
});

const composer = Html.ref("ChatComposerAssistant.composer", "div");

const Answer = Command.make(
  "ChatComposerAssistant.Answer",
  { args: {}, mode: "switch" },
  () => Effect.as(Effect.sleep("3 seconds"), Message.Answered()),
);

export const ChatComposerAssistant = Html.component({
  name: "ChatComposerAssistant",
  model: Schema.Struct({
    draft: ChatDraft,
    revision: Schema.Number,
    suggestions: Schema.UndefinedOr(ChatSuggestions),
    files: Schema.Array(Schema.String),
    problem: Schema.UndefinedOr(Schema.String),
    sent: Schema.Array(Sent),
    isAnswering: Schema.Boolean,
  }),
  message: Message,
  restore: false,
}).make({
  init: () => ({
    draft: emptyDraft,
    revision: 0,
    suggestions: undefined,
    files: ["week-32-sales.csv"],
    problem: undefined,
    sent: [],
    isAnswering: false,
  }),
  update: {
    Edited: ($, { draft, revision }) => $.evolve({ draft, revision }),
    Submitted: ($, { draft, text }) =>
      $.evolve({
        draft: emptyDraft,
        files: [],
        problem: undefined,
        sent: [
          ...$.model.sent,
          { text, tokens: tokensOf(draft), files: $.model.files },
        ],
        isAnswering: true,
      }).run(Answer.make({})),
    Stopped: ($) => $.evolve({ isAnswering: false }),
    Answered: ($) => $.evolve({ isAnswering: false }),
    Queried: ($, { character, query, id }) =>
      $.evolve({ suggestions: { id, items: suggest(character, query) } }),
    AddedFiles: ($, { names }) =>
      $.evolve({
        files: [...new Set([...$.model.files, ...names])],
        problem: undefined,
      }),
    RejectedFiles: ($, { problem }) => $.evolve({ problem }),
    RemovedFile: ($, { name }) =>
      $.evolve({ files: $.model.files.filter((file) => file !== name) }),
    PressedMention: ($) =>
      $.run(InsertIntoChatComposer.make({ ref: composer, insertion: "@" })),
  },
  view: (h, model) =>
    VStack(h, { gap: 4, width: "100%", maxWidth: 560 }).children(
      ChatMessageList(
        h,
        {
          key: "messages",
          label: "Sales assistant",
          isStreaming: model.isAnswering,
        },
        [
          ChatMessage(
            h,
            { sender: "assistant" },
            ChatMessageBubble(
              h,
              { variant: "ghost" },
              "I have the sales of all nine stores up to last night. What would you like to know?",
            ),
          ).key("greeting"),
          ...model.sent.map(({ text, tokens, files }, index) =>
            ChatMessage(h, { sender: "user" }, [
              ...files.map((name) => Token(h, { label: name }).key(name)),
              ChatMessageBubble(h, {}, ChatTokenizedText(h, { tokens }, text)),
            ]).key(`sent-${String(index)}`),
          ),
        ],
      ),
      ChatComposer(h, {
        key: "composer",
        editorRef: composer,
        label: "Message to the sales assistant",
        placeholder: "Ask about sales, @ a person or / for commands",
        isStopShown: model.isAnswering,
        props: {
          draft: model.draft,
          revision: model.revision,
          triggers: TRIGGERS,
          suggestions: model.suggestions,
          acceptedFiles: [".csv", "image/*"],
          maxFileSize: ByteSize.mebibytes(5),
        },
        status:
          model.problem === undefined
            ? undefined
            : { type: "error", message: model.problem },
        onEmit: {
          Edited: ({ draft, revision }) => Message.Edited({ draft, revision }),
          Submitted: ({ draft, text }) => Message.Submitted({ draft, text }),
          Stopped: () => Message.Stopped(),
          AddedFiles: ({ files }) =>
            Message.AddedFiles({ names: files.map(({ name }) => name) }),
          RejectedFiles: ({ files, reason }) =>
            Message.RejectedFiles({
              problem: `${files.map(({ name }) => name).join(", ")}: ${
                reason === "invalid-type"
                  ? "only pictures and .csv files"
                  : "5 MB at most"
              }`,
            }),
          PastedText: () => undefined,
          Queried: ({ character, query, id }) =>
            Message.Queried({ character, query, id }),
          AcceptedSuggestion: () => undefined,
        },
        drawer:
          model.files.length > 0 &&
          ChatComposerDrawer(
            h,
            { key: "files", count: model.files.length, label: "Attachments" },
            model.files.map((name) =>
              Token(h, {
                label: name,
                onRemove: Message.RemovedFile({ name }),
              }).key(name),
            ),
          ),
        footerActions: ({ attach }) => [
          IconButton(h, {
            label: "Attach a file",
            icon: Icon(h, { icon: "upload" }),
            variant: "ghost",
            element: attach(h.button),
          }).key("attach"),
          IconButton(h, {
            label: "Mention someone",
            icon: "@",
            variant: "ghost",
            onPress: Message.PressedMention(),
          }).key("mention"),
        ],
      }),
    ),
});
