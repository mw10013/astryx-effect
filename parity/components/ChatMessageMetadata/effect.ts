import { ChatMessageMetadata } from "#astryx-effect/ChatMessageMetadata.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  ChatMessageMetadata: (h, { props }) =>
    ChatMessageMetadata(h, props) ?? h.span,
};
