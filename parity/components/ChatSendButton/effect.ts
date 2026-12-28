import { ChatSendButton } from "#astryx-effect/ChatSendButton.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  ChatSendButton: (h, { props: { isDisabled, ...look } }) =>
    ChatSendButton(h, { ...look, props: { disabled: isDisabled } }),
};
