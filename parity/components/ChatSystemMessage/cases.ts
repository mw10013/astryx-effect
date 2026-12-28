import type { ChatSystemMessageProps } from "#astryx-effect/ChatSystemMessage.ts";
import type { BuiltInIconName } from "#astryx-effect/Icon.ts";
import type { Case, Node } from "#parity/cases.ts";
import { LONG, W } from "#parity/shared/cases.ts";

type SystemProps = Pick<ChatSystemMessageProps<never>, "variant"> & {
  readonly icon?: BuiltInIconName | undefined;
};

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly ChatSystemMessage: {
      readonly props: SystemProps;
      readonly children: readonly [string];
    };
  }
}

const system = (props: SystemProps, children: string): Node => ({
  component: "ChatSystemMessage",
  props,
  children: [children],
});

export const cases: readonly Case[] = [
  {
    id: "chat-system-message-default",
    width: W,
    node: system({}, "Conversation started"),
  },
  {
    id: "chat-system-message-divider",
    width: W,
    node: system({ variant: "divider" }, "Today"),
  },
  {
    id: "chat-system-message-icon",
    width: W,
    node: system({ icon: "info" }, "Ana joined"),
  },
  { id: "chat-system-message-long", width: W, node: system({}, LONG) },
];
