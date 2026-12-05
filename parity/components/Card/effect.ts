import { Card } from "#astryx-effect/Card.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  Card: (h, node, render) =>
    Card(h, node.props).children(...node.children.map(render)),
};
