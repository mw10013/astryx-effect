import { MultiSelector } from "#astryx-effect/MultiSelector.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  MultiSelector: (h, node) => MultiSelector(h, node.props),
};
