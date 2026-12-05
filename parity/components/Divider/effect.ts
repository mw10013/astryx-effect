import { Divider } from "#astryx-effect/Divider.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  Divider: (h, node) => Divider(h, node.props),
};
