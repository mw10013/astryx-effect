import { Button } from "astryx-effect/Button.ts";
import { Card } from "astryx-effect/Card.ts";
import { ChatLayout } from "astryx-effect/ChatLayout.ts";
import { ChatMessage } from "astryx-effect/ChatMessage.ts";
import { ChatMessageBubble } from "astryx-effect/ChatMessageBubble.ts";
import { ChatMessageList } from "astryx-effect/ChatMessageList.ts";
import { ScrollChatToMessage } from "astryx-effect/ChatStreamScroll.ts";
import { SegmentedControl } from "astryx-effect/SegmentedControl.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const CONVERSATIONS = {
  garden: [
    "The gate code changed, it is on the shed's door.",
    "Thanks. Did the beans survive the frost?",
    "Half of them. I put a fleece over the rest.",
    "I have spare seedlings, eight or so.",
    "Perfect, the bed by the wall is free.",
    "Shall we water in turns this week?",
    "I take Monday and Tuesday.",
    "Then I do the rest until Sunday.",
    "The hose leaks at the tap, by the way.",
    "I bring a new washer tomorrow.",
  ],
  choir: [
    "Rehearsal starts at seven, not half past.",
    "Do we sing the Fauré again?",
    "Yes, and two carols. Scores are in the folder.",
    "The altos are three short on Thursday.",
    "My sister could help out.",
    "Wonderful, send Jonas a note.",
    "Black clothes for the concert?",
    "Black with one red thing, whatever you like.",
    "A scarf it is.",
    "See you at seven.",
  ],
};
const Conversation = Schema.Literals(["garden", "choir"]);

const Message = UiSchema.TaggedEnum({
  Picked: { conversation: Conversation },
  PressedPinned: {},
});

const Messages = Html.ref("ChatLayoutConversations.messages", "div");

export const ChatLayoutConversations = Html.component({
  name: "ChatLayoutConversations",
  model: Schema.Struct({ conversation: Conversation }),
  message: Message,
  restore: false,
}).make({
  init: () => ({ conversation: "garden" }),
  update: {
    Picked: (_, { conversation }) => ({ conversation }),
    PressedPinned: ($) =>
      $.run(
        ScrollChatToMessage.make({
          ref: Messages,
          messageId: `${$.model.conversation}-0`,
        }),
      ),
  },
  view: (h, { conversation }) => {
    const messages = CONVERSATIONS[conversation].map((text, at) => ({
      id: `${conversation}-${String(at)}`,
      sender: at % 2 === 0 ? ("assistant" as const) : ("user" as const),
      text,
    }));
    return VStack(h, { gap: 3, width: "100%", maxWidth: 420 }).children(
      SegmentedControl(
        h,
        {
          label: "Conversation",
          props: { value: conversation },
          onEmit: {
            Picked: ({ value }) =>
              Message.Picked({
                conversation: value === "choir" ? "choir" : "garden",
              }),
          },
        },
        [
          { value: "garden", label: "Garden" },
          { value: "choir", label: "Choir" },
        ],
      ),
      Card(h, { height: 320, padding: 0 }).children(
        VStack(h, { height: "100%" }).children(
          ChatLayout(
            h,
            {
              conversationId: conversation,
              messageIds: messages.map(({ id }) => id),
              messagesRef: Messages,
              composer: Button(h, {
                label: "Go to the pinned message",
                variant: "primary",
                onPress: Message.PressedPinned(),
              }),
            },
            ChatMessageList(
              h,
              { label: conversation === "garden" ? "Garden" : "Choir" },
              messages.map(({ id, sender, text }) =>
                ChatMessage(
                  h,
                  { sender, messageId: id },
                  ChatMessageBubble(h, {}, text),
                ).key(id),
              ),
            ),
          ),
        ),
      ),
    );
  },
});
