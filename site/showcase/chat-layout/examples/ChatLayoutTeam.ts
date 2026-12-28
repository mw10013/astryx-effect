import { Button } from "astryx-effect/Button.ts";
import { Card } from "astryx-effect/Card.ts";
import { ChatLayout } from "astryx-effect/ChatLayout.ts";
import { ChatMessage } from "astryx-effect/ChatMessage.ts";
import { ChatMessageBubble } from "astryx-effect/ChatMessageBubble.ts";
import { ChatMessageList } from "astryx-effect/ChatMessageList.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Command from "effect/ui/Command";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const LINES = [
  "The van is booked for Saturday, eight in the morning.",
  "Great. Who has the key for the hall?",
  "I do. I can open it at seven.",
  "We need two people for the piano.",
  "Count me in.",
  "Me too, if there is coffee.",
  "There will be coffee, and Rosa's lemon cake.",
  "Do we take the chairs from the cellar as well?",
  "Yes, all forty. They fit if we stack them in fives.",
];
const PAGE = 8;
const NEWEST = 48;

const Message = UiSchema.TaggedEnum({
  ReachedTop: {},
  LoadedOlder: {},
  PressedReceive: {},
});

const LoadOlder = Command.make("ChatLayoutTeam.LoadOlder", {}, () =>
  Effect.as(Effect.sleep("900 millis"), Message.LoadedOlder()),
);

export const ChatLayoutTeam = Html.component({
  name: "ChatLayoutTeam",
  model: Schema.Struct({
    first: Schema.Number,
    last: Schema.Number,
    isLoading: Schema.Boolean,
  }),
  message: Message,
  restore: false,
}).make({
  init: () => ({ first: NEWEST - PAGE, last: NEWEST, isLoading: false }),
  update: {
    ReachedTop: ($) => $.evolve({ isLoading: true }).run(LoadOlder.make()),
    LoadedOlder: ($) =>
      $.evolve({ first: (first) => first - PAGE, isLoading: false }),
    PressedReceive: ($) => $.evolve({ last: (last) => last + 1 }),
  },
  view: (h, { first, last, isLoading }) => {
    const ids = Array.from({ length: last - first }, (_, at) =>
      String(first + at),
    );
    return Card(h, {
      width: "100%",
      maxWidth: 420,
      height: 380,
      padding: 0,
    }).children(
      VStack(h, { height: "100%" }).children(
        ChatLayout(
          h,
          {
            density: "compact",
            messageIds: ids,
            composer: Button(h, {
              label: "Receive a message",
              variant: "primary",
              onPress: Message.PressedReceive(),
            }),
          },
          ChatMessageList(
            h,
            {
              label: "Moving day",
              density: "compact",
              older: {
                hasOlder: first > 0,
                isLoading,
                oldestId: ids[0] ?? "",
                onReachTop: Message.ReachedTop(),
              },
            },
            ids.map((id) =>
              ChatMessage(
                h,
                {
                  sender: Number(id) % 3 === 0 ? "user" : "assistant",
                  messageId: id,
                },
                ChatMessageBubble(h, {}, LINES[Number(id) % LINES.length]),
              ).key(id),
            ),
          ),
        ),
      ),
    );
  },
});
