import { VStack } from "#astryx-effect/VStack.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  VStack: (h, node, render) =>
    VStack(h, node.props).children(...node.children.map(render)),
};
