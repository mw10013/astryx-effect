import type { Case, Node } from "#parity/cases.ts";
import { ringRoom, STATES, W } from "#parity/shared/cases.ts";

interface SendButtonProps {
  readonly isStopShown?: boolean | undefined;
  readonly isDisabled?: boolean | undefined;
  readonly size?: "sm" | "md" | undefined;
}

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly ChatSendButton: {
      readonly props: SendButtonProps;
      readonly children: readonly [];
    };
  }
}

const button = (props: SendButtonProps): Node => ({
  component: "ChatSendButton",
  props: { isDisabled: false, ...props },
  children: [],
});

export const cases: readonly Case[] = [
  { id: "chat-send-button", width: W, node: button({}) },
  { id: "chat-send-button-sm", width: W, node: button({ size: "sm" }) },
  {
    id: "chat-send-button-disabled",
    width: W,
    node: button({ isDisabled: true }),
  },
  {
    id: "chat-send-button-stop",
    width: W,
    node: button({ isStopShown: true }),
  },
  ...STATES.map((pseudo) => ({
    id: `chat-send-button-${pseudo}`,
    width: W,
    node: ringRoom(button({})),
    state: { pseudo, target: "Send" },
  })),
];
