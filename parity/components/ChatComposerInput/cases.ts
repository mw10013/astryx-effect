import type { ChatToken } from "#astryx-effect/chatToken.ts";
import type { Case, Node } from "#parity/cases.ts";
import { LONG, W } from "#parity/shared/cases.ts";

interface InputProps {
  readonly value?: string | undefined;
  readonly token?: ChatToken | undefined;
  readonly placeholder?: string | undefined;
  readonly maxRows?: number | undefined;
  readonly isDisabled?: boolean | undefined;
}

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly ChatComposerInput: {
      readonly props: InputProps;
      readonly children: readonly [];
    };
  }
}

const input = (props: InputProps): Node => ({
  component: "ChatComposerInput",
  props,
  children: [],
});

const ANA: ChatToken = {
  id: "ana",
  value: "@ana",
  label: "Ana Ruiz",
  variant: "blue",
};

export const cases: readonly Case[] = [
  {
    id: "chat-composer-input-empty",
    width: W,
    node: input({ placeholder: "Ask about sales" }),
  },
  {
    id: "chat-composer-input-max-rows",
    width: W,
    node: input({ value: LONG.repeat(3), maxRows: 2 }),
  },
  {
    id: "chat-composer-input-disabled",
    width: W,
    node: input({ value: "Hi", isDisabled: true }),
  },
  { id: "chat-composer-input-token", width: W, node: input({ token: ANA }) },
  {
    id: "chat-composer-input-token-icon",
    width: W,
    node: input({ token: { ...ANA, variant: undefined, icon: "check" } }),
  },
];
