import { Center } from "#astryx-effect/Center.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  Center: (h, node, render) =>
    Center(h, node.props).children(...node.children.map(render)),
};
