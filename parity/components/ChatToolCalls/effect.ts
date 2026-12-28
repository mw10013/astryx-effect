import { ChatToolCalls } from "#astryx-effect/ChatToolCalls.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  ChatToolCalls: (h, { props }) =>
    ChatToolCalls(h, { key: "calls", ...props }) ?? h.div,
};
