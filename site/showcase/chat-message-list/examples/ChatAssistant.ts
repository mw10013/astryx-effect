import { Avatar } from "astryx-effect/Avatar.ts";
import { ChatMessage } from "astryx-effect/ChatMessage.ts";
import { ChatMessageBubble } from "astryx-effect/ChatMessageBubble.ts";
import { ChatMessageList } from "astryx-effect/ChatMessageList.ts";
import { ChatMessageMetadata } from "astryx-effect/ChatMessageMetadata.ts";
import { ChatSystemMessage } from "astryx-effect/ChatSystemMessage.ts";
import {
  type ChatToken,
  ChatTokenizedText,
} from "astryx-effect/ChatTokenizedText.ts";
import { ChatToolCalls } from "astryx-effect/ChatToolCalls.ts";
import { CodeBlock } from "astryx-effect/CodeBlock.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Markdown } from "astryx-effect/Markdown.ts";
import { Token } from "astryx-effect/Token.ts";
import { VStack } from "astryx-effect/VStack.ts";
import type * as Html from "effect/ui/html/Html";

const MENTIONS: readonly ChatToken[] = [
  { id: "navi", value: "@navi", label: "@Navi", variant: "blue" },
];

const FINDING = `In \`middleware.ts\` the token is checked **before** the refresh runs:

1. A request arrives with an expired token.
2. \`validateToken()\` throws \`TokenExpiredError\`.
3. The catch block answers \`401\`, so \`refreshToken()\` never runs.`;

const FIX = `if (error instanceof TokenExpiredError) {
  const session = await refreshToken(cookies.refresh);
  if (session) return next(withSession(request, session));
}`;

export const ChatAssistant = <M>(h: Html.H<M>) =>
  VStack(h, { width: "100%", maxWidth: 720 }).children(
    ChatMessageList(h, { key: "assistant", label: "Chat with Navi" }, [
      ChatSystemMessage(h, { variant: "divider" }, "Today"),
      ChatMessage(h, { sender: "user" }, [
        HStack(h, { gap: 1, wrap: "wrap" }).children(
          Token(h, { label: "auth-service.ts" }),
          Token(h, { label: "middleware.ts" }),
        ),
        ChatMessageBubble(
          h,
          { metadata: ChatMessageMetadata(h, { timestamp: "10:15 AM" }) },
          ChatTokenizedText(
            h,
            { tokens: MENTIONS },
            "@navi can you review these two? Tokens expire, but the middleware doesn't refresh them.",
          ),
        ),
      ]),
      ChatMessage(
        h,
        {
          sender: "assistant",
          avatar: Avatar(h, { key: "navi", name: "Navi", size: "md" }),
        },
        [
          ChatMessageBubble(
            h,
            { variant: "ghost" },
            "Let me trace the refresh flow.",
          ),
          ChatToolCalls(h, {
            key: "reads",
            defaultIsExpanded: true,
            calls: [
              { name: "read", target: "auth-service.ts", duration: "45ms" },
              { name: "read", target: "middleware.ts", duration: "38ms" },
              {
                name: "bash",
                target: 'grep -rn "refreshToken" src/',
                duration: "120ms",
                node: "sandbox",
              },
            ],
          }),
          ChatMessageBubble(
            h,
            { variant: "ghost" },
            Markdown(h, {
              key: "finding",
              density: "compact",
              children: FINDING,
            }),
          ),
          ChatMessageBubble(
            h,
            { variant: "ghost", width: "100%" },
            CodeBlock(h, {
              title: "middleware.ts",
              language: "typescript",
              code: FIX,
              width: "100%",
            }),
          ),
          ChatToolCalls(h, {
            key: "edit",
            calls: [
              {
                name: "edit",
                target: "middleware.ts",
                duration: "85ms",
                additions: 8,
                deletions: 2,
              },
            ],
          }),
          ChatMessageMetadata(h, { timestamp: "10:16 AM", footer: "Navi 2" }),
        ],
      ),
      ChatMessage(h, { sender: "user" }, [
        ChatMessageBubble(
          h,
          { group: "first" },
          "Nice catch, that makes sense.",
        ),
        ChatMessageBubble(
          h,
          {
            group: "last",
            metadata: ChatMessageMetadata(h, {
              timestamp: "10:18 AM",
              status: "delivered",
            }),
          },
          "Can you add a test for the refresh path?",
        ),
      ]),
    ]),
  );
