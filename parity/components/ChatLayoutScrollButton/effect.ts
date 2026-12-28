import { ChatLayoutScrollButton } from "#astryx-effect/ChatLayoutScrollButton.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  ChatLayoutScrollButton: (h, { props }) => ChatLayoutScrollButton(h, props),
};
