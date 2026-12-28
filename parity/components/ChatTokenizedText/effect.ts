import { ChatTokenizedText } from "#astryx-effect/ChatTokenizedText.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  ChatTokenizedText: (h, { props, children }) =>
    ChatTokenizedText(h, props, children[0]),
};
