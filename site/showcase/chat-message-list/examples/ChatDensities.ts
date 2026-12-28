import { ChatMessage } from "astryx-effect/ChatMessage.ts";
import { ChatMessageBubble } from "astryx-effect/ChatMessageBubble.ts";
import {
  type ChatDensity,
  ChatMessageList,
} from "astryx-effect/ChatMessageList.ts";
import { Grid } from "astryx-effect/Grid.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import type * as Html from "effect/ui/html/Html";

const DENSITIES: readonly ChatDensity[] = ["compact", "balanced", "spacious"];

export const ChatDensities = <M>(h: Html.H<M>) =>
  Grid(h, { columns: { minWidth: 240 }, gap: 4, width: "100%" }).children(
    DENSITIES.map((density) =>
      VStack(h, { gap: 1 }).children(
        Text(h, { type: "label" }).children(density),
        ChatMessageList(
          h,
          { key: density, label: `${density} chat`, density, align: "top" },
          [
            ChatMessage(
              h,
              { sender: "user" },
              ChatMessageBubble(h, {}, "Table for four at 7?"),
            ),
            ChatMessage(h, { sender: "assistant", name: "Osteria Lupo" }, [
              ChatMessageBubble(h, { group: "first" }, "7 is full."),
              ChatMessageBubble(h, { group: "last" }, "We have 7:30."),
            ]),
          ],
        ),
      ),
    ),
  );
