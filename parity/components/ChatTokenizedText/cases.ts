import type { ChatToken } from "#astryx-effect/ChatTokenizedText.ts";
import type { Case, Node } from "#parity/cases.ts";
import { W } from "#parity/shared/cases.ts";

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly ChatTokenizedText: {
      readonly props: { readonly tokens?: readonly ChatToken[] | undefined };
      readonly children: readonly [string];
    };
  }
}

const tokenized = (children: string, tokens?: readonly ChatToken[]): Node => ({
  component: "ChatTokenizedText",
  props: { tokens },
  children: [children],
});

const ana: ChatToken = {
  id: "ana",
  value: "@ana",
  label: "@Ana Ruiz",
  variant: "blue",
};
const check: ChatToken = {
  id: "check",
  value: "/check",
  label: "Check",
  icon: "check",
};

export const cases: readonly Case[] = [
  {
    id: "chat-tokenized-text-plain",
    width: W,
    node: tokenized("Can you review these files?"),
  },
  {
    id: "chat-tokenized-text-tokens",
    width: W,
    node: tokenized(
      "@ana can you review these files? The refresh logic seems broken, so run /check first.",
      [ana, check],
    ),
  },
  {
    id: "chat-tokenized-text-in-bubble",
    width: W,
    node: {
      component: "ChatMessageBubble",
      props: {},
      children: [tokenized("Thanks @ana, running /check now.", [ana, check])],
    },
  },
];
