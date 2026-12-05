import { Selector } from "#astryx-effect/Selector.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  Selector: (h, node) => Selector(h, node.props),
};
