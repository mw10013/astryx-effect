import * as stylex from "@stylexjs/stylex";
import { Badge } from "astryx-effect/Badge.ts";
import { Button } from "astryx-effect/Button.ts";
import { Card } from "astryx-effect/Card.ts";
import { ChatMessageList } from "astryx-effect/ChatMessageList.ts";
import { ChatStreamScroll } from "astryx-effect/ChatStreamScroll.ts";
import { ChatSystemMessage } from "astryx-effect/ChatSystemMessage.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schedule from "effect/Schedule";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Html from "effect/ui/html/Html";
import * as Subscription from "effect/ui/Subscription";
import * as UiSchema from "effect/ui/UiSchema";

const STEPS = [
  "Checked out main",
  "Installed the dependencies",
  "Built the site",
  "Ran the tests",
  "Uploaded the assets",
  "Moved traffic to the new version",
  "Checked the health of every region",
];
const START = 14;
const LIMIT = 60;

const styles = stylex.create({
  viewport: { overflowY: "auto", height: 240 },
});

const Message = UiSchema.TaggedEnum({ Logged: {} });

export const ChatStreamScrollLog = Html.component({
  name: "ChatStreamScrollLog",
  model: Schema.Struct({ count: Schema.Number }),
  message: Message,
  restore: false,
}).make({
  init: () => ({ count: START }),
  update: { Logged: ($) => $.evolve({ count: (count) => count + 1 }) },
  subscriptions: ({ model }) => [
    model.count < LIMIT &&
      Subscription.make(
        "log",
        Stream.fromSchedule(Schedule.spaced("1200 millis")).pipe(
          Stream.map(() => Message.Logged()),
        ),
      ),
  ],
  view: (h, { count }) => {
    const ids = Array.from({ length: count }, (_, at) => String(at));
    return ChatStreamScroll(h, {
      props: { messageIds: ids },
      view: ({ viewport, content, toEnd, isFollowing, hasNewMessages }) =>
        Card(h, { width: "100%", maxWidth: 420 }).children(
          VStack(h, { gap: 3 }).children(
            HStack(h, { hAlign: "between", vAlign: "center" }).children(
              Text(h, { type: "label" }).children("Deploys"),
              Badge(h, {
                label: isFollowing ? "Live" : "Paused",
                variant: isFollowing ? "success" : "neutral",
              }),
            ),
            viewport(
              h.div.class(stylex.props(styles.viewport).className),
            ).children(
              content(h.div).children(
                ChatMessageList(
                  h,
                  { label: "Deploy log", density: "compact" },
                  ids.map((id) =>
                    ChatSystemMessage(
                      h,
                      { messageId: id },
                      `${id}. ${STEPS[Number(id) % STEPS.length] ?? ""}`,
                    ).key(id),
                  ),
                ),
              ),
            ),
            Button(h, {
              label: hasNewMessages ? "Show the new lines" : "Go to the end",
              size: "sm",
              element: toEnd(h.button).disabled(isFollowing),
            }),
          ),
        ),
    });
  },
});
