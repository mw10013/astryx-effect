import { Code } from "#astryx-effect/Code.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  Code: (h, node) => Code(h, node.props).children(...node.children),
};
