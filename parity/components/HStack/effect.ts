import { HStack } from "#astryx-effect/HStack.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  HStack: (h, node, render) =>
    HStack(h, node.props).children(...node.children.map(render)),
};
