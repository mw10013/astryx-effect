import { Blockquote } from "#astryx-effect/Blockquote.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  Blockquote: (h, node) => Blockquote(h, node.props, node.children),
};
