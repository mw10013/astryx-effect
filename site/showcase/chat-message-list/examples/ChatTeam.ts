import { Avatar } from "astryx-effect/Avatar.ts";
import { ChatMessage } from "astryx-effect/ChatMessage.ts";
import { ChatMessageBubble } from "astryx-effect/ChatMessageBubble.ts";
import { ChatMessageList } from "astryx-effect/ChatMessageList.ts";
import {
  ChatMessageMetadata,
  type ChatMessageMetadataProps,
} from "astryx-effect/ChatMessageMetadata.ts";
import { ChatSystemMessage } from "astryx-effect/ChatSystemMessage.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { Linkify, type LinkifyPattern } from "astryx-effect/Linkify.ts";
import { Text } from "astryx-effect/Text.ts";
import { Timestamp } from "astryx-effect/Timestamp.ts";
import { VStack } from "astryx-effect/VStack.ts";
import type * as Html from "effect/ui/html/Html";

const ISSUE: LinkifyPattern = {
  pattern: /#(?<issue>\d+)/gu,
  href: ({ groups }) =>
    `https://github.com/meta/astryx/issues/${groups?.issue ?? ""}`,
};

export const ChatTeam = <M>(h: Html.H<M>) => {
  const text = (words: string) => Linkify(h, { patterns: [ISSUE] }, words);
  const maya = Text(h, { type: "supporting" }).children("Maya Chen");
  const sentAt = (
    time: string,
    props: Pick<ChatMessageMetadataProps<M>, "status" | "footer"> = {},
  ) =>
    ChatMessageMetadata(h, {
      timestamp: Timestamp(h, {
        value: `2026-03-12T${time}:00Z`,
        format: "time",
        timezoneID: "UTC",
      }),
      ...props,
    });
  return VStack(h, { width: "100%", maxWidth: 720 }).children(
    ChatMessageList(h, { key: "team", label: "Release channel" }, [
      ChatSystemMessage(
        h,
        { icon: Icon(h, { icon: "info", size: "sm" }) },
        "Maya added Tomás to the channel",
      ),
      ChatMessage(
        h,
        {
          sender: "assistant",
          avatar: Avatar(h, { key: "maya", name: "Maya Chen", size: "md" }),
        },
        [
          ChatMessageBubble(
            h,
            { group: "first", name: maya },
            "Welcome! We cut the release today.",
          ),
          ChatMessageBubble(
            h,
            { group: "middle" },
            text("The notes are at https://astryx.atmeta.com/docs."),
          ),
          ChatMessageBubble(
            h,
            { group: "last", metadata: sentAt("09:12", { footer: "Edited" }) },
            text("Only #4312 is still open."),
          ),
        ],
      ).attr("aria-label", "Maya Chen"),
      ChatMessage(h, { sender: "user" }, [
        ChatMessageBubble(
          h,
          { group: "first" },
          "Thanks! I can take that one.",
        ),
        ChatMessageBubble(
          h,
          { group: "last", metadata: sentAt("09:14", { status: "read" }) },
          "Is there a deadline?",
        ),
      ]),
      ChatMessage(
        h,
        {
          sender: "assistant",
          avatar: Avatar(h, { key: "maya-2", name: "Maya Chen", size: "md" }),
        },
        ChatMessageBubble(
          h,
          { name: maya, metadata: sentAt("09:15") },
          text("Noon. Mail release@example.com when it's in."),
        ),
      ).attr("aria-label", "Maya Chen"),
      ChatMessage(
        h,
        { sender: "user" },
        ChatMessageBubble(
          h,
          { metadata: sentAt("09:16", { status: "error" }) },
          "On it.",
        ),
      ),
    ]),
  );
};
