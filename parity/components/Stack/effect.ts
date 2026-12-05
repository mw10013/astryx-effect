import { Stack } from "#astryx-effect/Stack.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  Stack: (h, node, render) =>
    Stack(h, node.props).children(...node.children.map(render)),
};
