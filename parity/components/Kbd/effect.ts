import { Kbd } from "#astryx-effect/Kbd.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  Kbd: (h, node) => Kbd(h, node.props),
};
