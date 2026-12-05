import { Text } from "#astryx-effect/Text.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  Text: (h, node, render) =>
    Text(h, node.props).children(...node.children.map(render)),
};
