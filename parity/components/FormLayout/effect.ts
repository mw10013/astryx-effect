import { FormLayout } from "#astryx-effect/FormLayout.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  FormLayout: (h, node, render) =>
    FormLayout(h, node.props).children(...node.children.map(render)),
};
