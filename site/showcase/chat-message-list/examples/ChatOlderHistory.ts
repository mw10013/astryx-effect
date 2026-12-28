import * as stylex from "@stylexjs/stylex";
import { ChatMessage } from "astryx-effect/ChatMessage.ts";
import { ChatMessageBubble } from "astryx-effect/ChatMessageBubble.ts";
import { ChatMessageList } from "astryx-effect/ChatMessageList.ts";
import { ChatSystemMessage } from "astryx-effect/ChatSystemMessage.ts";
import { VStack } from "astryx-effect/VStack.ts";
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

// A reversed column keeps its place from the end, so messages added above
// don't move the ones on screen.
const styles = stylex.create({
  scroller: { flexDirection: "column-reverse", overflowY: "auto" },
  list: { flex: "none" },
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
  view: (h, { first, isLoading }) =>
    VStack(h, {
      width: "100%",
      maxWidth: 480,
      height: 320,
      xstyle: styles.scroller,
    }).children(
      ChatMessageList(
        h,
        {
          label: "Chat with Ines",
          density: "compact",
          xstyle: styles.list,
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
          ...Array.from({ length: TOTAL - first }, (_, index) => {
            const at = first + index;
            return ChatMessage(
              h,
              { sender: at % 2 === 0 ? "user" : "assistant" },
              ChatMessageBubble(h, {}, LINES[at % LINES.length]),
            ).key(String(at));
          }),
        ],
      ),
    ),
});
