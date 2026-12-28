import type { ChatLayoutProps } from "#astryx-effect/ChatLayout.ts";
import type { Case, Child, Node } from "#parity/cases.ts";

interface LayoutProps extends Pick<ChatLayoutProps<never>, "density"> {
  readonly composer: Node;
  readonly emptyState?: string | undefined;
}

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly ChatLayout: {
      readonly props: LayoutProps;
      readonly children: readonly Child[];
    };
  }
}

const DENSITIES = ["compact", "balanced", "spacious"] as const;

const LINES = [
  "Which stores are open past nine?",
  "Alameda, Fruitvale and Lake Merritt.",
  "Does Fruitvale have the blue frame?",
  "Yes, one in 54 cm.",
  "Hold it for me, please.",
  "Done. It is yours until Friday.",
  "And a pump?",
  "Two kinds, from $18.",
];

const layout = (
  props: Omit<LayoutProps, "composer">,
  children: readonly Child[],
): Node => ({
  component: "VStack",
  props: { height: 360 },
  children: [
    {
      component: "ChatLayout",
      props: {
        ...props,
        composer: {
          component: "Card",
          props: {},
          children: ["Write a message"],
        },
      },
      children,
    },
  ],
});
const list = (density: LayoutProps["density"], lines: readonly string[]) => ({
  component: "ChatMessageList" as const,
  props: { density },
  children: lines.map((line, at): Node => ({
    component: "ChatMessage",
    props: { sender: at % 2 === 0 ? "user" : "assistant" },
    children: [{ component: "ChatMessageBubble", props: {}, children: [line] }],
  })),
});

export const cases: readonly Case[] = [
  ...DENSITIES.flatMap((density) => [
    {
      id: `chat-layout-${density}`,
      width: 480,
      node: layout({ density }, [list(density, LINES)]),
    },
    {
      id: `chat-layout-${density}-short`,
      width: 960,
      node: layout({ density }, [list(density, LINES.slice(0, 2))]),
    },
  ]),
  {
    id: "chat-layout-empty",
    width: 480,
    node: layout({ emptyState: "Ask about a bike" }, []),
  },
];
