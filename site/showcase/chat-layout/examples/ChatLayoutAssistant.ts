import { spacingVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { Avatar } from "astryx-effect/Avatar.ts";
import { Button } from "astryx-effect/Button.ts";
import { Card } from "astryx-effect/Card.ts";
import { ChatLayout } from "astryx-effect/ChatLayout.ts";
import { ChatMessage } from "astryx-effect/ChatMessage.ts";
import { ChatMessageBubble } from "astryx-effect/ChatMessageBubble.ts";
import { ChatMessageList } from "astryx-effect/ChatMessageList.ts";
import { ScrollChatToEnd } from "astryx-effect/ChatStreamScroll.ts";
import { Markdown } from "astryx-effect/Markdown.ts";
import { TextInput } from "astryx-effect/TextInput.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schedule from "effect/Schedule";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Html from "effect/ui/html/Html";
import * as Form from "effect/ui/kit/Form";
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

const styles = stylex.create({
  form: { display: "flex", gap: spacingVars["--spacing-2"] },
  field: { flex: 1, minWidth: 0 },
});

const Turn = Schema.Struct({
  id: Schema.String,
  sender: Schema.Literals(["user", "assistant"]),
  text: Schema.String,
});

const Message = UiSchema.TaggedEnum({
  EditedDraft: { draft: Schema.String },
  Sent: {},
  ReceivedChunk: { chunk: Schema.String },
  Finished: {},
});

const Messages = Html.ref("ChatLayoutAssistant.messages", "div");

export const ChatLayoutAssistant = Html.component({
  name: "ChatLayoutAssistant",
  model: Schema.Struct({
    turns: Schema.Array(Turn),
    draft: Schema.String,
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
    draft: "How do I bake my first loaf?",
    isAnswering: false,
  }),
  update: {
    EditedDraft: ($, { draft }) => $.evolve({ draft }),
    Sent: ($) => {
      const { turns, draft, isAnswering } = $.model;
      if (isAnswering || draft.trim() === "") return $.model;
      return $.evolve({
        turns: [
          ...turns,
          { id: String(turns.length), sender: "user", text: draft },
          { id: String(turns.length + 1), sender: "assistant", text: "" },
        ],
        draft: "",
        isAnswering: true,
      }).run(ScrollChatToEnd.make({ ref: Messages }));
    },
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
  view: (h, { turns, draft, isAnswering }) =>
    Card(h, { width: "100%", maxWidth: 560, height: 440, padding: 0 }).children(
      VStack(h, { height: "100%" }).children(
        ChatLayout(
          h,
          {
            messageIds: turns.map(({ id }) => id),
            messagesRef: Messages,
            composer: Form.Form(h, {
              onEmit: () => Message.Sent(),
              view: ({ root }) =>
                root(h.form)
                  .class(stylex.props(styles.form).className)
                  .children(
                    TextInput(h, {
                      label: "Ask the baker",
                      isLabelHidden: true,
                      placeholder: "Ask the baker",
                      props: { value: draft },
                      containerXstyle: styles.field,
                      onUpdate: ({ value }) =>
                        Message.EditedDraft({ draft: value }),
                    }),
                    Button(h, {
                      label: "Send",
                      variant: "primary",
                      props: {
                        type: "submit",
                        disabled: isAnswering,
                        focusableWhenDisabled: true,
                      },
                    }),
                  ),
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
