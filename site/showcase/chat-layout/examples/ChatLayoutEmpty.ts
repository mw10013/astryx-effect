import { Card } from "astryx-effect/Card.ts";
import { ChatLayout } from "astryx-effect/ChatLayout.ts";
import { ChatMessage } from "astryx-effect/ChatMessage.ts";
import { ChatMessageBubble } from "astryx-effect/ChatMessageBubble.ts";
import { ChatMessageList } from "astryx-effect/ChatMessageList.ts";
import { ClickableCard } from "astryx-effect/ClickableCard.ts";
import { EmptyState } from "astryx-effect/EmptyState.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const QUESTIONS = ["What fits in a 30 liter pack?", "Which trails allow dogs?"];

const Message = UiSchema.TaggedEnum({
  PickedQuestion: { question: Schema.String },
});

export const ChatLayoutEmpty = Html.component({
  name: "ChatLayoutEmpty",
  model: Schema.Struct({ asked: Schema.Array(Schema.String) }),
  message: Message,
}).make({
  init: () => ({ asked: [] }),
  update: {
    PickedQuestion: ($, { question }) =>
      $.evolve({ asked: [...$.model.asked, question] }),
  },
  view: (h, { asked }) =>
    Card(h, { width: "100%", height: 400, padding: 0 }).children(
      VStack(h, { height: "100%" }).children(
        ChatLayout(
          h,
          {
            density: "spacious",
            messageIds: asked.map((_, at) => String(at)),
            emptyState: EmptyState(h, {
              title: "Plan a day out",
              description: "Pick a question to start with.",
            }),
            composer: HStack(h, { gap: 2, wrap: "wrap" }).children(
              QUESTIONS.map((question) =>
                ClickableCard(h, {
                  label: question,
                  padding: 3,
                  onPress: Message.PickedQuestion({ question }),
                })
                  .key(question)
                  .children(Text(h, { type: "body" }).children(question)),
              ),
            ),
          },
          asked.length > 0 &&
            ChatMessageList(
              h,
              { density: "spacious", label: "Trip planner" },
              asked.map((question, at) =>
                ChatMessage(
                  h,
                  { sender: "user", messageId: String(at) },
                  ChatMessageBubble(h, {}, question),
                ).key(String(at)),
              ),
            ),
        ),
      ),
    ),
});
