import { Heading } from "#astryx-effect/Heading.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  Heading: (h, node, render) =>
    Heading(h, node.props).children(...node.children.map(render)),
};
