import * as stylex from "@stylexjs/stylex";
import { ChatMessage } from "astryx-effect/ChatMessage.ts";
import { ChatMessageBubble } from "astryx-effect/ChatMessageBubble.ts";
import { ChatMessageList } from "astryx-effect/ChatMessageList.ts";
import { ChatStreamScroll } from "astryx-effect/ChatStreamScroll.ts";
import { ChatSystemMessage } from "astryx-effect/ChatSystemMessage.ts";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Command from "effect/ui/Command";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const LINES = [
  "Did the seeds arrive?",
  "Yes, on Tuesday. Two kinds of tomato and the basil.",
  "Great. When do we start them?",
  "Six weeks before the last frost, so this weekend.",
  "I have trays from last year.",
  "Perfect. I'll bring the soil.",
  "How deep do the basil seeds go?",
  "They barely go in. Press them down and mist them.",
  "And the tomatoes?",
  "Half a centimeter, two to a cell.",
  "We need labels this time.",
  "Agreed. Nobody wants mystery peppers again.",
];
const PAGE = 6;
const TOTAL = 30;

const styles = stylex.create({
  scroller: { height: 320, maxWidth: 480, overflowY: "auto", width: "100%" },
});

const Message = UiSchema.TaggedEnum({ ReachedTop: {}, LoadedOlder: {} });

const LoadOlder = Command.make("ChatOlderHistory.LoadOlder", {}, () =>
  Effect.as(Effect.sleep("900 millis"), Message.LoadedOlder()),
);

export const ChatOlderHistory = Html.component({
  name: "ChatOlderHistory",
  model: Schema.Struct({ first: Schema.Number, isLoading: Schema.Boolean }),
  message: Message,
  restore: false,
}).make({
  init: () => ({ first: TOTAL - PAGE, isLoading: false }),
  update: {
    ReachedTop: ($) => $.evolve({ isLoading: true }).run(LoadOlder.make()),
    LoadedOlder: ($) =>
      $.evolve({ first: (first) => first - PAGE, isLoading: false }),
  },
  view: (h, { first, isLoading }) => {
    const ids = Array.from({ length: TOTAL - first }, (_, index) =>
      String(first + index),
    );
    return ChatStreamScroll(h, {
      props: { messageIds: ids },
      view: ({ viewport, content }) =>
        viewport(h.div.class(stylex.props(styles.scroller).className)).children(
          content(h.div).children(
            ChatMessageList(
              h,
              {
                label: "Chat with Ines",
                density: "compact",
                older: {
                  hasOlder: first > 0,
                  isLoading,
                  oldestId: String(first),
                  onReachTop: Message.ReachedTop(),
                },
              },
              [
                first === 0 &&
                  ChatSystemMessage(h, {}, "Conversation started").key("start"),
                ...ids.map((id) =>
                  ChatMessage(
                    h,
                    {
                      sender: Number(id) % 2 === 0 ? "user" : "assistant",
                      messageId: id,
                    },
                    ChatMessageBubble(h, {}, LINES[Number(id) % LINES.length]),
                  ).key(id),
                ),
              ],
            ),
          ),
        ),
    });
  },
});
