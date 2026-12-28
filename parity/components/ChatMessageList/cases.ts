import type { ChatMessageListProps } from "#astryx-effect/ChatMessageList.ts";
import type { Case, Child, Node } from "#parity/cases.ts";
import { W } from "#parity/shared/cases.ts";

type ListProps = Pick<
  ChatMessageListProps<never>,
  "density" | "gap" | "align"
> & { readonly emptyState?: string | undefined };

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly ChatMessageList: {
      readonly props: ListProps;
      readonly children: readonly Child[];
    };
  }
}

const list = (props: ListProps, ...children: Child[]): Node => ({
  component: "ChatMessageList",
  props,
  children,
});
const message = (sender: "user" | "assistant", ...lines: string[]): Node => ({
  component: "ChatMessage",
  props: { sender, name: sender === "assistant" ? "Navi" : undefined },
  children: lines.map((line) => ({
    component: "ChatMessageBubble",
    props: {},
    children: [line],
  })),
});
const TALK = [
  message("user", "Is the build green?"),
  message("assistant", "Yes, since 9:40.", "All 214 tests pass."),
];

export const cases: readonly Case[] = [
  ...(["compact", "balanced", "spacious"] as const).map((density) => ({
    id: `chat-message-list-${density}`,
    width: 480,
    node: list({ density }, ...TALK),
  })),
  { id: "chat-message-list-gap", width: 480, node: list({ gap: 10 }, ...TALK) },
  {
    id: "chat-message-list-own-density",
    width: 480,
    node: list({ density: "compact" }, TALK[0] ?? "", {
      component: "ChatMessage",
      props: { sender: "assistant", density: "spacious" },
      children: [
        { component: "ChatMessageBubble", props: {}, children: ["Spacious"] },
      ],
    }),
  },
  ...(["top", "bottom"] as const).map((align) => ({
    id: `chat-message-list-${align}`,
    width: W,
    node: {
      component: "VStack" as const,
      props: { height: 240 },
      children: [list({ align }, ...TALK.slice(0, 1))],
    },
  })),
  {
    id: "chat-message-list-empty",
    width: W,
    node: list({ emptyState: "No messages yet" }),
  },
];
