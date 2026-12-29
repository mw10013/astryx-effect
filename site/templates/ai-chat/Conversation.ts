// Copyright (c) Meta Platforms, Inc. and affiliates.
// Conversation from Astryx 0.7.35 templates/pages/ai-chat/page.tsx.

import { stackItem } from "@astryxdesign/core/Stack/stackItem.stylex";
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
import { ClickableCard } from "astryx-effect/ClickableCard.ts";
import { CodeBlock, CopyCode } from "astryx-effect/CodeBlock.ts";
import { svg } from "astryx-effect/glyph.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { Markdown } from "astryx-effect/Markdown.ts";
import { Text } from "astryx-effect/Text.ts";
import { Timestamp } from "astryx-effect/Timestamp.ts";
import { Token } from "astryx-effect/Token.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Command from "effect/ui/Command";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";
import { ChevronRight, FileText } from "lucide-static";

const MENTIONS: readonly ChatToken[] = [
  { id: "agent", value: "@agent", label: "@Agent", variant: "blue" },
];
export const ARTIFACT_TITLE = "JWT Token Refresh: Design & Rollout";

const FINDING = `Found the issue. In \`middleware.ts\`, the token validation runs **before** the refresh check. When a token expires, the middleware rejects the request immediately instead of attempting a refresh.

Here's the problematic sequence:

1. Request arrives with an expired access token
2. \`validateToken()\` throws \`TokenExpiredError\`
3. The catch block returns \`401\` — never reaching \`refreshToken()\`

The fix is to catch \`TokenExpiredError\` specifically and attempt a refresh before rejecting:`;

const RESULTS = `Added a test for the refresh flow. All **4 tests** pass:

| Test | Status |
|------|--------|
| Valid token passes through | ✅ |
| Expired token triggers refresh | ✅ |
| Expired token with invalid refresh returns 401 | ✅ |
| Malformed token returns 401 immediately | ✅ |`;

const DRAFT = `I've drafted a design doc covering the problem, the fix, and the test matrix — pulling straight from the changes we just made.\n\nOpen the document below to review it. Want me to expand any section?`;

const ROLLOUT = `On it — adding a **Rollout & Monitoring** section with a staged flag ramp and the alert thresholds. Updating the document now.`;

const FIX = `async function authMiddleware(req: Request) {
  try {
    const decoded = validateToken(req.headers.authorization);
    req.user = decoded;
  } catch (err) {
    if (err instanceof TokenExpiredError) {
      // Attempt silent refresh before rejecting
      const refreshed = await refreshToken(req.cookies.refreshToken);
      if (refreshed) {
        req.user = refreshed.user;
        req.newAccessToken = refreshed.accessToken;
        return next(req);
      }
    }
    return new Response('Unauthorized', { status: 401 });
  }
  return next(req);
}`;

const TEST = `describe('authMiddleware', () => {
  it('refreshes an expired token silently', async () => {
    const expiredToken = createExpiredJWT(mockUser);
    const validRefresh = createRefreshToken(mockUser);

    const req = mockRequest({
      authorization: \`Bearer \${expiredToken}\`,
      cookies: { refreshToken: validRefresh },
    });

    const res = await authMiddleware(req);

    expect(res.status).toBe(200);
    expect(req.user.id).toBe(mockUser.id);
    expect(req.newAccessToken).toBeDefined();
  });
});`;

const artifactCard = <M>(h: Html.H<M>, open: M) =>
  ClickableCard(
    h,
    {
      label: `Open ${ARTIFACT_TITLE}`,
      onPress: open,
      variant: "muted",
      padding: 3,
      maxWidth: 360,
    },
    HStack(h, { gap: 3, vAlign: "center", width: "100%" }).children(
      Icon(h, { icon: svg(FileText), size: "md", color: "secondary" }),
      VStack(h, { gap: 0, xstyle: stackItem({ size: "fill" }) }).children(
        Text(h, { type: "label", weight: "semibold" }).children(ARTIFACT_TITLE),
        Text(h, { type: "supporting", color: "secondary" }).children(
          "Document",
        ),
      ),
      Icon(h, { icon: svg(ChevronRight), size: "sm", color: "secondary" }),
    ),
  );

const CopyStatus = Schema.Literals(["idle", "copied", "failed"]);
const SnippetMessage = UiSchema.TaggedEnum({
  Copy: { code: Schema.String },
  Copied: { status: CopyStatus },
});
const Snippet = Html.component({
  name: "AiChatSnippet",
  props: Schema.Struct({ title: Schema.String, code: Schema.String }),
  model: Schema.Struct({ status: CopyStatus }),
  message: SnippetMessage,
  restore: false,
}).make({
  init: () => ({ status: "idle" }),
  update: {
    Copy: ($, { code }) =>
      $.run(
        CopyCode.make({ code }).pipe(
          Command.map((status) => SnippetMessage.Copied({ status })),
        ),
      ),
    Copied: ($, { status }) => $.evolve({ status }),
  },
  view: (h, { status }) =>
    CodeBlock(h, {
      ...h.props,
      language: "typescript",
      width: "100%",
      onCopyPress: SnippetMessage.Copy({ code: h.props.code }),
      copyStatus: status,
    }),
});

export const conversation = <M>(h: Html.H<M>, open: M) => {
  const agent = (key: string) => Avatar(h, { key, name: "Agent", size: "md" });
  const meta = (time: string, detail?: "delivered" | "agent") =>
    ChatMessageMetadata(h, {
      timestamp: Timestamp(h, {
        key: time,
        value: `2026-04-29T${time}`,
        format: "time",
      }),
      status: detail === "delivered" ? "delivered" : undefined,
      footer:
        detail === "agent" &&
        Text(h, { type: "supporting", color: "secondary" }).children("Agent"),
    });
  const markdown = (key: string, children: string) =>
    ChatMessageBubble(
      h,
      { variant: "ghost" },
      Markdown(h, { key, density: "compact", children }),
    );
  const snippet = (title: string, code: string) =>
    ChatMessageBubble(
      h,
      { variant: "ghost", width: "100%" },
      Snippet(h, { key: title, props: { title, code } }),
    );
  return ChatMessageList(h, { key: "conversation", label: "Chat with Agent" }, [
    ChatSystemMessage(h, { variant: "divider" }, "Today"),
    ChatMessage(h, { sender: "user" }, [
      HStack(h, { gap: 1, wrap: "wrap" }).children(
        Token(h, { label: "auth-service.ts" }),
        Token(h, { label: "middleware.ts" }),
      ),
      ChatMessageBubble(
        h,
        { metadata: meta("10:15:00") },
        ChatTokenizedText(
          h,
          { tokens: MENTIONS },
          "@agent Can you review these auth files? The JWT refresh logic seems broken — tokens expire but the middleware doesn't catch it.",
        ),
      ),
    ]),
    ChatMessage(h, { sender: "assistant", avatar: agent("review") }, [
      ChatMessageBubble(
        h,
        { variant: "ghost" },
        "Looking into the auth files now. Let me read through the code and trace the token refresh flow.",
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
            node: "cli:remote-server",
          },
        ],
      }),
      markdown("finding", FINDING),
      snippet("middleware.ts", FIX),
      ChatToolCalls(h, {
        key: "fix",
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
      meta("10:15:30", "agent"),
    ]),
    ChatMessage(h, { sender: "user" }, [
      ChatMessageBubble(h, { group: "first" }, "Nice catch, that makes sense"),
      ChatMessageBubble(
        h,
        { group: "last", metadata: meta("10:16:00", "delivered") },
        "Can you also add a test for the refresh path?",
      ),
    ]),
    ChatMessage(h, { sender: "assistant", avatar: agent("tests") }, [
      ChatToolCalls(h, {
        key: "tests",
        defaultIsExpanded: true,
        calls: [
          { name: "read", target: "middleware.test.ts", duration: "32ms" },
          {
            name: "edit",
            target: "middleware.test.ts",
            duration: "110ms",
            additions: 24,
            deletions: 0,
          },
          {
            name: "bash",
            target: "yarn test middleware",
            duration: "3.2s",
            node: "cli:remote-server",
          },
        ],
      }),
      markdown("results", RESULTS),
      snippet("middleware.test.ts", TEST),
      meta("10:16:45"),
    ]),
    ChatSystemMessage(h, {}, "Changes saved to workspace"),
    ChatMessage(
      h,
      { sender: "user" },
      ChatMessageBubble(
        h,
        { metadata: meta("10:18:00") },
        "Looks solid. Before I open the PR, can you write up a short design doc explaining the token-refresh flow for the team?",
      ),
    ),
    ChatMessage(h, { sender: "assistant", avatar: agent("doc") }, [
      markdown("draft", DRAFT),
      ChatMessageBubble(
        h,
        { variant: "ghost", width: "100%", metadata: meta("10:18:40") },
        artifactCard(h, open),
      ),
    ]),
    ChatMessage(
      h,
      { sender: "user" },
      ChatMessageBubble(
        h,
        { metadata: meta("10:20:00", "delivered") },
        "This is great. Can you add a section on rollout and monitoring at the end?",
      ),
    ),
    ChatMessage(h, { sender: "assistant", avatar: agent("rollout") }, [
      markdown("rollout", ROLLOUT),
      ChatToolCalls(h, {
        key: "rollout",
        calls: [
          {
            name: "edit",
            target: "docs/token-refresh.md",
            status: "running",
            node: "cli:remote-server",
          },
        ],
      }),
      meta("10:20:30"),
    ]),
  ]);
};
