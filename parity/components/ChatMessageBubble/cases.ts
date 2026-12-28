import type { ChatMessageBubbleProps } from "#astryx-effect/ChatMessageBubble.ts";
import type { Case, Child, Node } from "#parity/cases.ts";
import { LONG, W } from "#parity/shared/cases.ts";

type BubbleProps = Pick<
  ChatMessageBubbleProps<never>,
  "variant" | "group" | "width"
> & {
  readonly name?: string | undefined;
  readonly metadata?: Node | undefined;
};

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly ChatMessageBubble: {
      readonly props: BubbleProps;
      readonly children: readonly Child[];
    };
  }
}

const bubble = (props: BubbleProps, ...children: Child[]): Node => ({
  component: "ChatMessageBubble",
  props,
  children,
});

export const cases: readonly Case[] = [
  ...(["filled", "ghost"] as const).map((variant) => ({
    id: `chat-message-bubble-${variant}`,
    width: W,
    node: bubble({ variant }, "The build is green."),
  })),
  ...(["first", "middle", "last"] as const).map((group) => ({
    id: `chat-message-bubble-${group}`,
    width: W,
    node: bubble({ group }, "The build is green."),
  })),
  {
    id: "chat-message-bubble-long",
    width: 600,
    node: bubble({}, `${LONG}. ${LONG}.`),
  },
  {
    id: "chat-message-bubble-width",
    width: W,
    node: bubble({ width: 160 }, LONG),
  },
  {
    id: "chat-message-bubble-full-width",
    width: 600,
    node: bubble({ width: "100%", name: "Ana Ruiz" }, "Full width"),
  },
];
