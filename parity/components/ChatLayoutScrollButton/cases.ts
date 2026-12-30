import type { ChatLayoutScrollButtonProps } from "#astryx-effect/ChatLayoutScrollButton.ts";
import type { Case, CaseState } from "#parity/cases.ts";
import { STATES, W } from "#parity/shared/cases.ts";

type ButtonProps = Pick<
  ChatLayoutScrollButtonProps<never>,
  "isVisible" | "label"
>;

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly ChatLayoutScrollButton: {
      readonly props: ButtonProps;
      readonly children: readonly [];
    };
  }
}

const button = (id: string, props: ButtonProps, state?: CaseState): Case => ({
  id: `chat-layout-scroll-button-${id}`,
  width: W,
  node: { component: "ChatLayoutScrollButton", props, children: [] },
  state,
});

export const cases: readonly Case[] = [
  button("icon", { isVisible: true }),
  button("label", { isVisible: true, label: "New messages" }),
  { ...button("hidden", { isVisible: false }), drawsNothing: true },
  ...STATES.map((pseudo) =>
    button(
      pseudo,
      { isVisible: true, label: "New messages" },
      { pseudo, target: "New messages" },
    ),
  ),
];
