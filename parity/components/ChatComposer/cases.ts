import type { ChatComposerLookProps } from "#astryx-effect/ChatComposer.ts";
import type { Case, Node } from "#parity/cases.ts";
import { LONG, vstack, W } from "#parity/shared/cases.ts";

type Slot = "headerActions" | "headerContext" | "footerActions" | "sendActions";

interface ComposerProps
  extends
    Pick<
      ChatComposerLookProps<never>,
      | "placeholder"
      | "density"
      | "elevation"
      | "isStopShown"
      | "status"
      | "statusPosition"
    >,
    Readonly<Partial<Record<Slot, string>>> {
  readonly value?: string | undefined;
  readonly isDisabled?: boolean | undefined;
}

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly ChatComposer: {
      readonly props: ComposerProps;
      readonly children: readonly [];
    };
  }
}

const composer = (props: ComposerProps): Node => ({
  component: "ChatComposer",
  props: { placeholder: "Ask about sales", ...props },
  children: [],
});

/** At its box's width, with room for its shadow and focus ring. */
const framed = (node: Node): Node => vstack({ padding: 2 }, node);

const ERROR = { type: "error", message: "The message was not sent" } as const;

export const cases: readonly Case[] = [
  { id: "chat-composer-empty", width: W, node: framed(composer({})) },
  {
    id: "chat-composer-text",
    width: W,
    node: framed(composer({ value: "How did store 14 do?" })),
  },
  {
    id: "chat-composer-rows",
    width: W,
    node: framed(composer({ value: `${LONG}\n${LONG}` })),
  },
  {
    id: "chat-composer-slots",
    width: 480,
    node: framed(
      composer({
        value: "Hi",
        headerActions: "Sales",
        headerContext: "12% of context",
        footerActions: "Attach",
        sendActions: "Dictate",
      }),
    ),
  },
  {
    id: "chat-composer-flat",
    width: W,
    node: framed(composer({ elevation: "none" })),
  },
  {
    id: "chat-composer-compact",
    width: W,
    node: framed(composer({ density: "compact", value: "Hi" })),
  },
  {
    id: "chat-composer-stop",
    width: W,
    node: framed(composer({ isStopShown: true })),
  },
  {
    id: "chat-composer-disabled",
    width: W,
    node: framed(composer({ isDisabled: true, value: "Hi" })),
  },
  {
    id: "chat-composer-error",
    width: W,
    node: framed(composer({ status: ERROR })),
  },
  {
    id: "chat-composer-warning-top",
    width: W,
    node: framed(
      composer({
        status: { type: "warning", message: "You are nearly out of messages" },
        statusPosition: "top",
      }),
    ),
  },
  {
    id: "chat-composer-focus-visible",
    width: W,
    node: framed(composer({ value: "Hi" })),
    state: { pseudo: "focus-visible", target: "Message input" },
  },
  {
    id: "chat-composer-flat-focus-visible",
    width: W,
    node: framed(composer({ elevation: "none", value: "Hi" })),
    state: { pseudo: "focus-visible", target: "Message input" },
  },
];
