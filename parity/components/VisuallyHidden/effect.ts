import { VisuallyHidden } from "#astryx-effect/VisuallyHidden.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  VisuallyHidden: (h, node, render) =>
    VisuallyHidden(h, node.props).children(...node.children.map(render)),
};
