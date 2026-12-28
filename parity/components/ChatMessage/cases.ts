import type { ChatMessageProps } from "#astryx-effect/ChatMessage.ts";
import type { Case, Child, Node, NodeOf } from "#parity/cases.ts";
import { LONG, text } from "#parity/shared/cases.ts";

type MessageProps = Pick<ChatMessageProps<never>, "sender" | "density"> & {
  readonly name?: string | undefined;
  readonly avatar?: Node | undefined;
  readonly metadata?: Node | undefined;
};

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly ChatMessage: {
      readonly props: MessageProps;
      readonly children: readonly Child[];
    };
  }
}

const WIDTH = 480;

const avatar: Node = {
  component: "Avatar",
  props: { name: "Ana Ruiz", size: "md" },
  children: [],
};
const bubble = (
  children: string,
  props: NodeOf<"ChatMessageBubble">["props"] = {},
): Node => ({ component: "ChatMessageBubble", props, children: [children] });
const metadata = (
  props: NodeOf<"ChatMessageMetadata">["props"] = {},
): Node => ({
  component: "ChatMessageMetadata",
  props: { timestamp: "2:30 PM", status: "read", ...props },
  children: [],
});
const message = (props: MessageProps, ...children: Child[]): Node => ({
  component: "ChatMessage",
  props,
  children,
});

const SENDERS = ["user", "assistant", "system"] as const;
const DENSITIES = ["compact", "balanced", "spacious"] as const;

const grouped = (metadataNode: Node) => [
  bubble("Morning! The build is green.", { group: "first", name: "Ana Ruiz" }),
  bubble("I moved the token check above the cache.", { group: "middle" }),
  bubble("Can you take a look?", { group: "last", metadata: metadataNode }),
];

export const cases: readonly Case[] = [
  ...SENDERS.map((sender) => ({
    id: `chat-message-${sender}`,
    width: WIDTH,
    node: message(
      { sender, avatar, name: "Ana Ruiz", metadata: metadata() },
      text("The build is green."),
    ),
  })),
  ...DENSITIES.flatMap((density) =>
    (["user", "assistant"] as const).map((sender) => ({
      id: `chat-message-${density}-${sender}-group`,
      width: WIDTH,
      node: message({ sender, density, avatar }, ...grouped(metadata())),
    })),
  ),
  {
    id: "chat-message-no-avatar",
    width: WIDTH,
    node: message({ sender: "assistant" }, bubble(LONG)),
  },
  {
    id: "chat-message-metadata-child",
    width: WIDTH,
    node: message({ sender: "user" }, bubble("On it."), metadata()),
  },
];
