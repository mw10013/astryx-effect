import { Avatar } from "astryx-effect/Avatar.ts";
import { Button } from "astryx-effect/Button.ts";
import { ChatMessage } from "astryx-effect/ChatMessage.ts";
import { ChatMessageBubble } from "astryx-effect/ChatMessageBubble.ts";
import { ChatMessageList } from "astryx-effect/ChatMessageList.ts";
import { ChatToolCalls } from "astryx-effect/ChatToolCalls.ts";
import { EmptyState } from "astryx-effect/EmptyState.ts";
import { StreamingText } from "astryx-effect/StreamingText.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schedule from "effect/Schedule";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Html from "effect/ui/html/Html";
import * as Subscription from "effect/ui/Subscription";
import * as UiSchema from "effect/ui/UiSchema";

const ANSWER =
  "Three stores are open past 9 tonight: Alameda until 10, Fruitvale until 11 and Lake Merritt until midnight. Fruitvale is the closest, 12 minutes by bike, and it has the blue 54 cm frame in stock. 🚲 Shall I hold it for you?";
const CHUNKS = ANSWER.match(/[\s\S]{1,45}/gu) ?? [];

const Message = UiSchema.TaggedEnum({
  PressedAsk: {},
  ReceivedChunk: { chunk: Schema.String },
  Finished: {},
});

export const ChatStreaming = Html.component({
  name: "ChatStreaming",
  model: Schema.Struct({
    phase: Schema.Literals(["empty", "streaming", "done"]),
    answer: Schema.String,
  }),
  message: Message,
  restore: false,
}).make({
  init: () => ({ phase: "empty", answer: "" }),
  update: {
    PressedAsk: ($) => $.evolve({ phase: "streaming", answer: "" }),
    ReceivedChunk: ($, { chunk }) =>
      $.evolve({ answer: $.model.answer + chunk }),
    Finished: ($) => $.evolve({ phase: "done" }),
  },
  subscriptions: ({ model }) => [
    model.phase === "streaming" &&
      Subscription.make(
        "answer",
        Stream.fromIterable(CHUNKS).pipe(
          Stream.schedule(Schedule.spaced("400 millis")),
          Stream.map((chunk) => Message.ReceivedChunk({ chunk })),
          Stream.concat(Stream.succeed(Message.Finished())),
        ),
      ),
  ],
  view: (h, { phase, answer }) => {
    const isStreaming = phase === "streaming";
    return VStack(h, {
      gap: 3,
      width: "100%",
      maxWidth: 560,
      minHeight: 340,
    }).children(
      ChatMessageList(
        h,
        {
          label: "Store finder",
          isStreaming,
          emptyState: EmptyState(h, {
            title: "Find a bike",
            description: "Ask which stores are open and what they have.",
          }),
        },
        phase === "empty"
          ? []
          : [
              ChatMessage(
                h,
                { sender: "user" },
                ChatMessageBubble(
                  h,
                  {},
                  "Which stores near me are open late, and is the blue frame in stock?",
                ),
              ).key("question"),
              ChatMessage(
                h,
                {
                  sender: "assistant",
                  avatar: Avatar(h, { name: "Navi", size: "md" }),
                },
                [
                  ChatToolCalls(h, {
                    key: "searches",
                    calls: [
                      {
                        name: "search_stores",
                        target: "open after 9 PM",
                        status: answer === "" ? "running" : "complete",
                        duration: "0.4s",
                      },
                    ],
                  }),
                  answer !== "" &&
                    ChatMessageBubble(
                      h,
                      {},
                      StreamingText(h, {
                        key: "answer",
                        props: { text: answer, isStreaming },
                        view: ({ text }) => h.span.children(text),
                      }),
                    ),
                ],
              ).key("answer"),
            ],
      ),
      Button(h, {
        label: phase === "done" ? "Ask again" : "Ask",
        props: { disabled: isStreaming, focusableWhenDisabled: true },
        onPress: Message.PressedAsk(),
      }),
    );
  },
});
