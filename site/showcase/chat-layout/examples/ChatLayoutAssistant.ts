import { Avatar } from "astryx-effect/Avatar.ts";
import { Card } from "astryx-effect/Card.ts";
import {
  ChatComposer,
  ChatDraft,
  type ChatSuggestion,
  ChatSuggestions,
  emptyDraft,
  fromText,
} from "astryx-effect/ChatComposer.ts";
import { ChatComposerDrawer } from "astryx-effect/ChatComposerDrawer.ts";
import { ChatLayout } from "astryx-effect/ChatLayout.ts";
import { ChatMessage } from "astryx-effect/ChatMessage.ts";
import { ChatMessageBubble } from "astryx-effect/ChatMessageBubble.ts";
import { ChatMessageList } from "astryx-effect/ChatMessageList.ts";
import { ScrollChatToEnd } from "astryx-effect/ChatStreamScroll.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { IconButton } from "astryx-effect/IconButton.ts";
import { Markdown } from "astryx-effect/Markdown.ts";
import { Token } from "astryx-effect/Token.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schedule from "effect/Schedule";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Html from "effect/ui/html/Html";
import * as Subscription from "effect/ui/Subscription";
import * as UiSchema from "effect/ui/UiSchema";

const ANSWER = `Start a sourdough loaf the evening before.

**Evening**

1. Mix 400 g of flour with 280 g of water and let it rest for an hour.
2. Add 80 g of active starter and 8 g of salt.
3. Fold the dough four times, half an hour apart.
4. Shape it, put it in a basket and leave it in the fridge.

**Morning**

1. Heat the oven to 250 °C with a pot inside.
2. Score the loaf and bake it in the closed pot for 25 minutes.
3. Take the lid off and bake it 20 minutes more, until it is dark brown.

Let it cool for an hour before you cut it. The crumb is still setting, and a loaf cut too early is gummy.`;
const CHUNKS = ANSWER.match(/[\s\S]{1,24}/gu) ?? [];

const COMMANDS: readonly ChatSuggestion[] = [
  { id: "scale", label: "Scale a recipe", insertion: "/scale" },
  { id: "plan", label: "Plan a baking day", insertion: "/plan" },
  { id: "rescue", label: "Rescue a dough", insertion: "/rescue" },
];

const Turn = Schema.Struct({
  id: Schema.String,
  sender: Schema.Literals(["user", "assistant"]),
  text: Schema.String,
});

const Message = UiSchema.TaggedEnum({
  Edited: { draft: ChatDraft, revision: Schema.Number },
  Submitted: { text: Schema.String },
  Stopped: {},
  Queried: { query: Schema.String, id: Schema.Number },
  AddedFiles: { names: Schema.Array(Schema.String) },
  RemovedFile: { name: Schema.String },
  ReceivedChunk: { chunk: Schema.String },
  Finished: {},
});

const Messages = Html.ref("ChatLayoutAssistant.messages", "div");

export const ChatLayoutAssistant = Html.component({
  name: "ChatLayoutAssistant",
  model: Schema.Struct({
    turns: Schema.Array(Turn),
    draft: ChatDraft,
    revision: Schema.Number,
    suggestions: Schema.UndefinedOr(ChatSuggestions),
    files: Schema.Array(Schema.String),
    isAnswering: Schema.Boolean,
  }),
  message: Message,
  restore: false,
}).make({
  init: () => ({
    turns: [
      { id: "0", sender: "user", text: "Is my starter ready to bake with?" },
      {
        id: "1",
        sender: "assistant",
        text: "Drop a spoonful in water. If it floats, it is ready.",
      },
    ],
    draft: fromText("How do I bake my first loaf?"),
    revision: 0,
    suggestions: undefined,
    files: ["starter.jpg"],
    isAnswering: false,
  }),
  update: {
    Edited: ($, { draft, revision }) => $.evolve({ draft, revision }),
    Submitted: ($, { text }) => {
      const { turns, isAnswering } = $.model;
      if (isAnswering) return $.model;
      return $.evolve({
        turns: [
          ...turns,
          { id: String(turns.length), sender: "user", text },
          { id: String(turns.length + 1), sender: "assistant", text: "" },
        ],
        draft: emptyDraft,
        files: [],
        isAnswering: true,
      }).run(ScrollChatToEnd.make({ ref: Messages }));
    },
    Stopped: ($) => $.evolve({ isAnswering: false }),
    Queried: ($, { query, id }) =>
      $.evolve({
        suggestions: {
          id,
          items: COMMANDS.filter(({ label }) =>
            label.toLowerCase().includes(query.toLowerCase()),
          ),
        },
      }),
    AddedFiles: ($, { names }) =>
      $.evolve({ files: [...new Set([...$.model.files, ...names])] }),
    RemovedFile: ($, { name }) =>
      $.evolve({ files: $.model.files.filter((file) => file !== name) }),
    ReceivedChunk: ($, { chunk }) =>
      $.evolve({
        turns: $.model.turns.map((turn, at, { length }) =>
          at === length - 1 ? { ...turn, text: turn.text + chunk } : turn,
        ),
      }),
    Finished: ($) => $.evolve({ isAnswering: false }),
  },
  subscriptions: ({ model }) => [
    model.isAnswering &&
      Subscription.make(
        "answer",
        Stream.fromIterable(CHUNKS).pipe(
          Stream.schedule(Schedule.spaced("120 millis")),
          Stream.map((chunk) => Message.ReceivedChunk({ chunk })),
          Stream.concat(Stream.succeed(Message.Finished())),
        ),
      ),
  ],
  view: (h, { turns, draft, revision, suggestions, files, isAnswering }) =>
    Card(h, { width: "100%", maxWidth: 560, height: 440, padding: 0 }).children(
      VStack(h, { height: "100%" }).children(
        ChatLayout(
          h,
          {
            messagesRef: Messages,
            composer: ChatComposer(h, {
              label: "Ask the baker",
              placeholder: "Ask the baker, or type /",
              maxRows: 5,
              isStopShown: isAnswering,
              props: {
                draft,
                revision,
                triggers: [{ character: "/", label: "Commands" }],
                suggestions,
                acceptedFiles: ["image/*"],
              },
              onEmit: {
                Edited: (edited) =>
                  Message.Edited({
                    draft: edited.draft,
                    revision: edited.revision,
                  }),
                Submitted: ({ text }) => Message.Submitted({ text }),
                Stopped: () => Message.Stopped(),
                Queried: ({ query, id }) => Message.Queried({ query, id }),
                AddedFiles: (added) =>
                  Message.AddedFiles({
                    names: added.files.map(({ name }) => name),
                  }),
                RejectedFiles: () => undefined,
                PastedText: () => undefined,
                AcceptedSuggestion: () => undefined,
              },
              drawer:
                files.length > 0 &&
                ChatComposerDrawer(
                  h,
                  { key: "photos", count: files.length, label: "Photos" },
                  files.map((name) =>
                    Token(h, {
                      label: name,
                      onRemove: Message.RemovedFile({ name }),
                    }).key(name),
                  ),
                ),
              footerActions: ({ attach }) =>
                IconButton(h, {
                  label: "Add a photo",
                  icon: Icon(h, { icon: "upload" }),
                  variant: "ghost",
                  element: attach(h.button),
                }),
            }),
          },
          ChatMessageList(
            h,
            { label: "Chat with the baker", isStreaming: isAnswering },
            turns.map(({ id, sender, text }, at) =>
              sender === "user"
                ? ChatMessage(
                    h,
                    { sender, messageId: id },
                    ChatMessageBubble(h, {}, text),
                  ).key(id)
                : ChatMessage(
                    h,
                    {
                      sender,
                      messageId: id,
                      avatar: Avatar(h, {
                        key: id,
                        name: "Baker",
                        size: "md",
                      }),
                    },
                    ChatMessageBubble(
                      h,
                      { variant: "ghost" },
                      text === ""
                        ? "Thinking…"
                        : Markdown(h, {
                            key: id,
                            children: text,
                            density: "compact",
                            isStreaming: isAnswering && at === turns.length - 1,
                          }),
                    ),
                  ).key(id),
            ),
          ),
        ),
      ),
    ),
});
